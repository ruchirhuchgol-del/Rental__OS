// ============================================
// Rental Living OS - Razorpay Webhook Handler
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { handleRazorpayWebhook, verifyRazorpaySignature } from '@/lib/services/payment.service';

// POST /api/webhooks/razorpay - Handle Razorpay webhooks
export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!signature) {
      console.error('Missing Razorpay signature');
      return NextResponse.json(
        { success: false, error: 'Missing signature' },
        { status: 400 }
      );
    }

    // Verify signature
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (secret && !verifyRazorpaySignature(rawBody, signature, secret)) {
      console.error('Invalid Razorpay signature');
      return NextResponse.json(
        { success: false, error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Parse payload
    const payload = JSON.parse(rawBody);

    // Handle webhook
    const result = await handleRazorpayWebhook(payload);

    if (result.success) {
      return NextResponse.json({ success: true });
    } else {
      return NextResponse.json(
        { success: false, error: 'Failed to process webhook' },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error('Error processing Razorpay webhook:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
