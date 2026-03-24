// ============================================
// Rental Living OS - Send OTP API
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { storeOTP, sendOTPSMS } from '@/lib/auth';
import { z } from 'zod';

const requestOTPSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone } = requestOTPSchema.parse(body);

    // Generate and store OTP
    const otp = await storeOTP(phone);

    // Send OTP via SMS
    const result = await sendOTPSMS(phone, otp);

    if (!result.success) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'SMS_FAILED', 
            message: result.error || 'Failed to send OTP' 
          } 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: 'OTP sent successfully',
      // In development, return OTP for testing
      ...(process.env.NODE_ENV === 'development' && { otp })
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'Invalid phone number',
            details: error.errors 
          } 
        },
        { status: 400 }
      );
    }
    console.error('Error sending OTP:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to send OTP' 
        } 
      },
      { status: 500 }
    );
  }
}
