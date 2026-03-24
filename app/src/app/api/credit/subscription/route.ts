// ============================================
// Credit Building Subscription API
// GET /api/credit/subscription - Get subscription status
// POST /api/credit/subscription - Subscribe to credit building
// PATCH /api/credit/subscription - Update subscription
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { CreditBuildingService } from '@/lib/services/credit.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    const subscription = await CreditBuildingService.getSubscription(userId)

    return NextResponse.json({
      success: true,
      data: { subscription },
    })
  } catch (error) {
    console.error('Get subscription error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch subscription' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, planType, action } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    if (action === 'report') {
      // Bulk report payments to bureau
      const result = await CreditBuildingService.bulkReportToBureau(userId)
      return NextResponse.json({
        success: true,
        data: { result },
      })
    }

    if (action === 'report-single') {
      const { paymentId } = body
      const result = await CreditBuildingService.reportPaymentToBureau(paymentId)
      return NextResponse.json({
        success: true,
        data: { result },
      })
    }

    const subscription = await CreditBuildingService.subscribe(userId, planType || 'basic')

    return NextResponse.json({
      success: true,
      data: { subscription },
    })
  } catch (error) {
    console.error('Subscribe error:', error)
    return NextResponse.json(
      { success: false, error: { message: (error as Error).message || 'Failed to subscribe' } },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, action } = body

    if (!userId || !action) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID and action are required' } },
        { status: 400 }
      )
    }

    let subscription

    switch (action) {
      case 'pause':
        subscription = await CreditBuildingService.pauseSubscription(userId)
        break
      case 'resume':
        subscription = await CreditBuildingService.resumeSubscription(userId)
        break
      case 'cancel':
        subscription = await CreditBuildingService.cancelSubscription(userId)
        break
      default:
        return NextResponse.json(
          { success: false, error: { message: 'Invalid action' } },
          { status: 400 }
        )
    }

    return NextResponse.json({
      success: true,
      data: { subscription },
    })
  } catch (error) {
    console.error('Update subscription error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to update subscription' } },
      { status: 500 }
    )
  }
}
