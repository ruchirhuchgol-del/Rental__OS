// ============================================
// Rental Living OS - Verify OTP API
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { verifyOTP, generateSessionToken, createOrUpdateUser, setSessionCookie } from '@/lib/auth';
import { z } from 'zod';
import { db } from '@/lib/db';

const verifyOTPSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number'),
  otp: z.string().length(6, 'OTP must be 6 digits'),
  name: z.string().min(2).max(100).optional(), // For new users
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { phone, otp, name } = verifyOTPSchema.parse(body);

    // Verify OTP
    const isValid = await verifyOTP(phone, otp);
    
    if (!isValid) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'INVALID_OTP', 
            message: 'Invalid or expired OTP' 
          } 
        },
        { status: 400 }
      );
    }

    // Create or update user
    const user = await createOrUpdateUser(phone, name);

    // Generate session token
    const token = generateSessionToken(user.id);

    // Create response
    const response = NextResponse.json({ 
      success: true, 
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          avatar: user.avatar,
          upiId: user.upiId,
        },
        isNewUser: !user.email, // User is new if they don't have email
      }
    });

    // Set session cookie
    setSessionCookie(response, token);

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: { 
            code: 'VALIDATION_ERROR', 
            message: 'Invalid input',
            details: error.errors 
          } 
        },
        { status: 400 }
      );
    }
    console.error('Error verifying OTP:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: { 
          code: 'INTERNAL_ERROR', 
          message: 'Failed to verify OTP' 
        } 
      },
      { status: 500 }
    );
  }
}
