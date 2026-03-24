// ============================================
// Rental Living OS - Payments API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createPaymentSchema } from '@/lib/validations';
import { 
  createPayment, 
  getPaymentById, 
  getPayments,
  createRazorpayOrder,
  recordManualPayment,
  cancelPayment 
} from '@/lib/services/payment.service';
import { z } from 'zod';

// GET /api/payments - Get payments
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const paymentId = searchParams.get('paymentId');
    const homeId = searchParams.get('homeId');
    const userId = searchParams.get('userId');
    const status = searchParams.get('status') as any;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // Get single payment
    if (paymentId) {
      const payment = await getPaymentById(paymentId);
      
      if (!payment) {
        return NextResponse.json(
          { success: false, error: { code: 'PAYMENT_NOT_FOUND', message: 'Payment not found' } },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: payment });
    }

    // Get payments for home
    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID or Payment ID is required' } },
        { status: 400 }
      );
    }

    const { payments, total } = await getPayments(homeId, {
      status,
      userId: userId || undefined,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      data: payments,
      meta: {
        page,
        limit,
        total,
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// POST /api/payments - Create payment or Razorpay order
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, userId, ...data } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    switch (action) {
      case 'create':
        const validated = createPaymentSchema.parse(data);
        const payment = await createPayment(userId, validated);
        return NextResponse.json({ success: true, data: payment }, { status: 201 });

      case 'create_order':
        if (!data.paymentId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_PAYMENT_ID', message: 'Payment ID is required' } },
            { status: 400 }
          );
        }
        const order = await createRazorpayOrder(data.paymentId);
        return NextResponse.json({ success: true, data: order });

      case 'record_manual':
        if (!data.paymentId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_PAYMENT_ID', message: 'Payment ID is required' } },
            { status: 400 }
          );
        }
        const manualPayment = await recordManualPayment(userId, data.paymentId, data.transactionReference);
        return NextResponse.json({ success: true, data: manualPayment });

      case 'cancel':
        if (!data.paymentId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_PAYMENT_ID', message: 'Payment ID is required' } },
            { status: 400 }
          );
        }
        const cancelledPayment = await cancelPayment(userId, data.paymentId);
        return NextResponse.json({ success: true, data: cancelledPayment });

      default:
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_ACTION', message: 'Invalid action specified' } },
          { status: 400 }
        );
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.errors } },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error processing payment:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
