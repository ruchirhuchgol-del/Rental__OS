// ============================================
// Rental Living OS - Auth Utilities
// Phone OTP Authentication System
// ============================================

import { db } from '@/lib/db';
import { redis } from '@/lib/redis';
import crypto from 'crypto';
import { NextResponse } from 'next/server';

// ============================================
// CONFIGURATION
// ============================================

const JWT_SECRET = process.env.JWT_SECRET || 'rental-living-os-secret-key-change-in-production';
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const SESSION_EXPIRY_DAYS = 7;

// ============================================
// REDIS OTP STORAGE (Persistent)
// ============================================

const OTP_PREFIX = 'otp:';

// ============================================
// OTP FUNCTIONS
// ============================================

/**
 * Generate a 6-digit OTP
 */
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Store OTP for a phone number and return the OTP
 */
export async function storeOTP(phone: string): Promise<string> {
  const otp = generateOTP();
  const key = `${OTP_PREFIX}${phone}`;
  
  // Store OTP with expiry and reset attempts
  await redis.set(key, JSON.stringify({
    otp,
    phone,
    attempts: 0,
  }), 'EX', Math.floor(OTP_EXPIRY_MS / 1000));

  // In development, log the OTP
  if (process.env.NODE_ENV === 'development') {
    console.log(`
╔══════════════════════════════════════════════╗
║  RENTAL LIVING OS - OTP                      ║
╠══════════════════════════════════════════════╣
║  Phone: +91 ${phone}                          ║
║  OTP:   ${otp}                                ║
╚══════════════════════════════════════════════╝
    `);
  }

  return otp;
}

/**
 * Verify OTP for a phone number
 */
export async function verifyOTP(phone: string, inputOTP: string): Promise<boolean> {
  const key = `${OTP_PREFIX}${phone}`;
  const data = await redis.get(key);

  if (!data) {
    return false;
  }

  const record = JSON.parse(data) as { otp: string; attempts: number };

  // Check attempts (max 3)
  if (record.attempts >= 3) {
    await redis.del(key);
    return false;
  }

  // Verify OTP
  if (record.otp !== inputOTP) {
    record.attempts++;
    // Update record with incremented attempts
    await redis.set(key, JSON.stringify(record), 'KEEPTTL' as any); // ioredis supports KEEPTTL
    return false;
  }

  // Delete used OTP
  await redis.del(key);
  return true;
}

// ============================================
// JWT FUNCTIONS
// ============================================

interface JWTPayload {
  userId: string;
  iat: number;
  exp: number;
}

/**
 * Generate a simple JWT-like token
 */
export function generateSessionToken(userId: string): string {
  const payload: JWTPayload = {
    userId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (SESSION_EXPIRY_DAYS * 24 * 60 * 60),
  };

  // Create token (header.payload.signature)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadStr = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payloadStr}`)
    .digest('base64url');

  return `${header}.${payloadStr}.${signature}`;
}

/**
 * Verify and decode a session token
 */
export function verifySessionToken(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const [header, payloadStr, signature] = parts;

    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${payloadStr}`)
      .digest('base64url');

    if (signature !== expectedSignature) {
      return null;
    }

    // Decode payload
    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString()) as JWTPayload;

    // Check expiration
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// ============================================
// USER FUNCTIONS
// ============================================

/**
 * Create or update user after OTP verification
 */
export async function createOrUpdateUser(phone: string, name?: string): Promise<{
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  avatar: string | null;
  upiId: string | null;
}> {
  // Find existing user
  let user = await db.user.findUnique({
    where: { phone },
  });

  if (!user) {
    // Create new user
    user = await db.user.create({
      data: {
        phone,
        name: name || null,
        email: null,
      },
    });
  } else if (name && name !== user.name) {
    // Update name if provided
    user = await db.user.update({
      where: { id: user.id },
      data: { name },
    });
  }

  return user;
}

/**
 * Get current user from session
 */
export async function getSessionUser(): Promise<{
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  avatar: string | null;
  upiId: string | null;
} | null> {
  // In server components, we need to read cookies differently
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;

  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    return null;
  }

  const user = await db.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      avatar: true,
      upiId: true,
    },
  });

  return user;
}

/**
 * Set session cookie on response
 */
export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_EXPIRY_DAYS * 24 * 60 * 60,
    path: '/',
  });
}

// ============================================
// SMS SERVICE (Mock for development)
// ============================================

/**
 * Send OTP via SMS
 * In production, integrate with MSG91, Twilio, or similar
 */
export async function sendOTPSMS(phone: string, otp: string): Promise<{ success: boolean; error?: string }> {
  // In development, just log it (already logged in storeOTP)
  if (process.env.NODE_ENV === 'development') {
    return { success: true };
  }

  // Production SMS integration (MSG91 example)
  // Uncomment and configure when ready
  /*
  try {
    const response = await fetch('https://api.msg91.com/api/v5/otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'authkey': process.env.MSG91_AUTH_KEY!,
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID,
        mobile: `91${phone}`,
        otp,
      }),
    });

    const data = await response.json();
    return { success: data.type === 'success' };
  } catch (error) {
    return { success: false, error: 'Failed to send OTP' };
  }
  */

  return { success: true };
}
