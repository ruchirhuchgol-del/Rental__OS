import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { redis } from '@/lib/redis';

// ============================================
// Rental Living OS - Global Middleware
// Rate Limiting & Security Headers
// ============================================

const RATE_LIMIT_PREFIX = 'rate-limit:';
const OTP_LIMIT = 5; // 5 requests per minute
const PAYMENT_LIMIT = 30; // 30 requests per minute

const ALLOWED_ORIGINS = [
  process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  'https://checkout.razorpay.com',
];

async function isRateLimited(key: string, limit: number, windowSeconds: number = 60): Promise<boolean> {
  const currentCount = await redis.incr(`${RATE_LIMIT_PREFIX}${key}`);
  
  if (currentCount === 1) {
    await redis.expire(`${RATE_LIMIT_PREFIX}${key}`, windowSeconds);
  }
  
  return currentCount > limit;
}

export async function middleware(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'anonymous';
  const path = request.nextUrl.pathname;

  // 1. Rate Limiting for OTP
  if (path === '/api/auth/otp') {
    const limited = await isRateLimited(`otp:${ip}`, OTP_LIMIT);
    if (limited) {
      return NextResponse.json(
        { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Too many OTP requests. Please try again in a minute.' } },
        { status: 429 }
      );
    }
  }

  // 2. Rate Limiting for Payments
  if (path.startsWith('/api/payments')) {
    const limited = await isRateLimited(`payments:${ip}`, PAYMENT_LIMIT);
    if (limited) {
      return NextResponse.json(
        { success: false, error: { code: 'TOO_MANY_REQUESTS', message: 'Slow down. Too many payment requests.' } },
        { status: 429 }
      );
    }
  }

  // 3. Security Headers
  const response = NextResponse.next();
  
  // CORS
  const origin = request.headers.get('origin');
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-razorpay-signature');
  response.headers.set('Access-Control-Allow-Credentials', 'true');

  // Strict Security Headers
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  
  // Content Security Policy (Strict)
  const csp = `
    default-src 'self';
    script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com;
    style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
    img-src 'self' data: https://*.razorpay.com https://*.googleusercontent.com;
    font-src 'self' https://fonts.gstatic.com;
    connect-src 'self' https://api.razorpay.com;
    frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com;
  `.replace(/\s+/g, ' ').trim();
  
  response.headers.set('Content-Security-Policy', csp);

  return response;
}

export const config = {
  matcher: [
    '/api/auth/otp',
    '/api/payments/:path*',
  ],
};
