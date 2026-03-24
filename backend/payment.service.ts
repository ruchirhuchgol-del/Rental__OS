// ============================================
// Rental Living OS - Payment Service
// Enterprise-grade payment processing with Razorpay
// ============================================

import { db } from '@/lib/db';
import type {
    CreatePaymentInput,
    Payment,
    PaymentStatus,
    PaymentWithUsers
} from '@/types';
import crypto from 'crypto';
import { logActivity, validateHomePermission } from './home.service';

// ============================================
// PAYMENT CREATION
// ============================================

/**
 * Create a payment record
 */
export async function createPayment(
  userId: string,
  input: CreatePaymentInput
): Promise<Payment> {
  await validateHomePermission(input.homeId, userId, ['OWNER', 'ADMIN', 'MEMBER']);

  // Check for idempotency
  if (input.idempotencyKey) {
    const existingPayment = await db.payment.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });

    if (existingPayment) {
      return existingPayment;
    }
  }

  const payment = await db.payment.create({
    data: {
      homeId: input.homeId,
      fromUserId: userId,
      toUserId: input.toUserId,
      amount: input.amount,
      method: input.method,
      notes: input.notes,
      idempotencyKey: input.idempotencyKey,
      status: 'PENDING',
    },
  });

  await logActivity(input.homeId, userId, 'created', 'payment', payment.id, undefined, {
    amount: input.amount,
    method: input.method,
  });

  return payment;
}

/**
 * Get payment by ID
 */
export async function getPaymentById(paymentId: string): Promise<PaymentWithUsers | null> {
  return db.payment.findUnique({
    where: { id: paymentId },
    include: {
      fromUser: {
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          phone: true,
          upiId: true,
        },
      },
      toUser: {
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          phone: true,
          upiId: true,
        },
      },
    },
  });
}

/**
 * Get payments for a home with filtering
 */
export async function getPayments(
  homeId: string,
  options?: {
    status?: PaymentStatus;
    userId?: string;
    page?: number;
    limit?: number;
  }
): Promise<{ payments: PaymentWithUsers[]; total: number }> {
  const page = options?.page || 1;
  const limit = options?.limit || 20;

  const where: Record<string, unknown> = { homeId };

  if (options?.status) {
    where.status = options.status;
  }

  if (options?.userId) {
    where.OR = [
      { fromUserId: options.userId },
      { toUserId: options.userId },
    ];
  }

  const [payments, total] = await Promise.all([
    db.payment.findMany({
      where,
      include: {
        fromUser: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            phone: true,
            upiId: true,
          },
        },
        toUser: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            phone: true,
            upiId: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.payment.count({ where }),
  ]);

  return { payments, total };
}

// ============================================
// RAZORPAY INTEGRATION
// ============================================

// Razorpay configuration (would be from env in production)
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

interface RazorpayOrderResponse {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
  created_at: number;
}

/**
 * Create Razorpay order for payment
 */
export async function createRazorpayOrder(
  paymentId: string
): Promise<{ orderId: string; amount: number; currency: string }> {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new Error('Payment not found');
  }

  if (payment.status !== 'PENDING') {
    throw new Error('Payment is not in pending state');
  }

  // Create order with Razorpay
  const orderData = {
    amount: Math.round(payment.amount * 100), // Amount in paise
    currency: 'INR',
    receipt: payment.id,
    payment_capture: 1, // Auto capture
  };

  // In production, make actual API call to Razorpay
  // For development, simulate the response
  const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Update payment with order ID
  await db.payment.update({
    where: { id: paymentId },
    data: {
      razorpayOrderId: mockOrderId,
      status: 'PROCESSING',
    },
  });

  return {
    orderId: mockOrderId,
    amount: payment.amount,
    currency: 'INR',
  };
}

/**
 * Verify Razorpay webhook signature
 */
export function verifyRazorpaySignature(
  body: string,
  signature: string,
  secret: string = RAZORPAY_KEY_SECRET
): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

/**
 * Handle Razorpay webhook
 */
export async function handleRazorpayWebhook(
  payload: {
    event: string;
    payload: {
      payment: {
        entity: {
          id: string;
          order_id: string;
          amount: number;
          currency: string;
          status: string;
          method: string;
        };
      };
    };
  }
): Promise<{ success: boolean; paymentId?: string }> {
  if (payload.event === 'payment.captured') {
    const paymentEntity = payload.payload.payment.entity;
    
    // Find payment by Razorpay order ID
    const payment = await db.payment.findFirst({
      where: { razorpayOrderId: paymentEntity.order_id },
    });

    if (!payment) {
      console.error('Payment not found for order:', paymentEntity.order_id);
      return { success: false };
    }

    // Check for idempotency (already processed)
    if (payment.status === 'COMPLETED') {
      return { success: true, paymentId: payment.id };
    }

    // Validate amount
    const expectedAmount = Math.round(payment.amount * 100);
    if (paymentEntity.amount !== expectedAmount) {
      console.error('Amount mismatch:', {
        expected: expectedAmount,
        received: paymentEntity.amount,
      });
      return { success: false };
    }

    // Update payment status in transaction
    await db.$transaction(async (tx) => {
      // Update payment
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          razorpayPaymentId: paymentEntity.id,
          completedAt: new Date(),
        },
      });

      // Update balances
      // Payer's balance increases (they paid off debt)
      await tx.homeMember.update({
        where: {
          homeId_userId: {
            homeId: payment.homeId,
            userId: payment.fromUserId,
          },
        },
        data: {
          balance: { increment: payment.amount },
        },
      });

      // Payee's balance decreases (they received payment)
      await tx.homeMember.update({
        where: {
          homeId_userId: {
            homeId: payment.homeId,
            userId: payment.toUserId,
          },
        },
        data: {
          balance: { decrement: payment.amount },
        },
      });
    });

    await logActivity(
      payment.homeId,
      payment.fromUserId,
      'completed',
      'payment',
      payment.id,
      undefined,
      { amount: payment.amount, method: paymentEntity.method }
    );

    return { success: true, paymentId: payment.id };
  }

  if (payload.event === 'payment.failed') {
    const paymentEntity = payload.payload.payment.entity;
    
    const payment = await db.payment.findFirst({
      where: { razorpayOrderId: paymentEntity.order_id },
    });

    if (payment) {
      await db.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          failedAt: new Date(),
        },
      });
    }

    return { success: true };
  }

  return { success: false };
}

// ============================================
// MANUAL PAYMENT RECORDING
// ============================================

/**
 * Record a manual payment (cash/bank transfer)
 */
export async function recordManualPayment(
  userId: string,
  paymentId: string,
  transactionReference?: string
): Promise<Payment> {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new Error('Payment not found');
  }

  if (payment.fromUserId !== userId && payment.toUserId !== userId) {
    throw new Error('You are not authorized to update this payment');
  }

  return db.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: 'COMPLETED',
        upiTransactionId: transactionReference,
        completedAt: new Date(),
      },
    });

    // Update balances
    await tx.homeMember.update({
      where: {
        homeId_userId: {
          homeId: payment.homeId,
          userId: payment.fromUserId,
        },
      },
      data: {
        balance: { increment: payment.amount },
      },
    });

    await tx.homeMember.update({
      where: {
        homeId_userId: {
          homeId: payment.homeId,
          userId: payment.toUserId,
        },
      },
      data: {
        balance: { decrement: payment.amount },
      },
    });

    await logActivity(
      payment.homeId,
      userId,
      'completed',
      'payment',
      payment.id,
      undefined,
      { amount: payment.amount, manual: true }
    );

    return updatedPayment;
  });
}

/**
 * Cancel a pending payment
 */
export async function cancelPayment(
  userId: string,
  paymentId: string
): Promise<Payment> {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new Error('Payment not found');
  }

  if (payment.fromUserId !== userId) {
    throw new Error('Only the payer can cancel this payment');
  }

  if (payment.status !== 'PENDING' && payment.status !== 'PROCESSING') {
    throw new Error('Cannot cancel a payment that is not pending or processing');
  }

  const cancelledPayment = await db.payment.update({
    where: { id: paymentId },
    data: {
      status: 'CANCELLED',
    },
  });

  await logActivity(payment.homeId, userId, 'cancelled', 'payment', paymentId);

  return cancelledPayment;
}
