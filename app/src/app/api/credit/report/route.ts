// ============================================
// Credit Report API
// GET /api/credit/report - Get credit reports
// POST /api/credit/report - Request new credit report
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { CreditReportService } from '@/lib/services/credit.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const action = searchParams.get('action')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    if (action === 'latest') {
      const report = await CreditReportService.getLatestCreditScore(userId)
      const analysis = await CreditReportService.getCreditScoreAnalysis(userId)
      return NextResponse.json({
        success: true,
        data: { report, analysis },
      })
    }

    if (action === 'analysis') {
      const analysis = await CreditReportService.getCreditScoreAnalysis(userId)
      return NextResponse.json({
        success: true,
        data: { analysis },
      })
    }

    const reports = await CreditReportService.getCreditReports(userId)

    return NextResponse.json({
      success: true,
      data: { reports },
    })
  } catch (error) {
    console.error('Get credit report error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch credit report' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, bureau, consentGiven, consentIp } = body

    if (!userId || !bureau) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID and bureau are required' } },
        { status: 400 }
      )
    }

    if (!consentGiven) {
      return NextResponse.json(
        { success: false, error: { message: 'Consent is required to fetch credit report' } },
        { status: 400 }
      )
    }

    const report = await CreditReportService.requestCreditReport({
      userId,
      bureau,
      consentGiven,
      consentIp,
    })

    return NextResponse.json({
      success: true,
      data: { report },
    })
  } catch (error) {
    console.error('Request credit report error:', error)
    return NextResponse.json(
      { success: false, error: { message: (error as Error).message || 'Failed to request credit report' } },
      { status: 500 }
    )
  }
}
