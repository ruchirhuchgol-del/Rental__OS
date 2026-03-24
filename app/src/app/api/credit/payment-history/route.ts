// ============================================
// Rent Payment History API
// GET /api/credit/payment-history - Get payment history
// POST /api/credit/payment-history - Record payment
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { RentPaymentHistoryService, CreditBuildingService } from '@/lib/services/credit.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const action = searchParams.get('action')
    const limit = searchParams.get('limit')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    if (action === 'summary') {
      const summary = await RentPaymentHistoryService.getPaymentSummary(userId)
      return NextResponse.json({
        success: true,
        data: { summary },
      })
    }

    const history = await RentPaymentHistoryService.getPaymentHistory(
      userId,
      limit ? parseInt(limit) : undefined
    )

    return NextResponse.json({
      success: true,
      data: { history },
    })
  } catch (error) {
    console.error('Get payment history error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch payment history' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, homeId, paymentDate, amount, dueDate, status, daysLate, verificationSource, paymentId, reportToBureau } = body

    if (!userId || !paymentDate || !amount || !dueDate) {
      return NextResponse.json(
        { success: false, error: { message: 'Missing required fields' } },
        { status: 400 }
      )
    }

    const payment = await RentPaymentHistoryService.recordRentPayment({
      userId,
      homeId,
      paymentDate: new Date(paymentDate),
      amount,
      dueDate: new Date(dueDate),
      status,
      daysLate,
      verificationSource,
      paymentId,
    })

    // Optionally report to bureau
    if (reportToBureau) {
      try {
        await CreditBuildingService.reportPaymentToBureau(payment.id)
      } catch (e) {
        console.error('Failed to report to bureau:', e)
      }
    }

    return NextResponse.json({
      success: true,
      data: { payment },
    })
  } catch (error) {
    console.error('Record payment error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to record payment' } },
      { status: 500 }
    )
  }
}
