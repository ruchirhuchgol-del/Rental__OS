// ============================================
// Legal Templates API
// GET /api/esign/templates - Get templates
// POST /api/esign/templates - Create template
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { LegalTemplateService, StampDutyService } from '@/lib/services/esign.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const jurisdiction = searchParams.get('jurisdiction')
    const action = searchParams.get('action')

    // Calculate stamp duty
    if (action === 'stamp-duty') {
      const state = searchParams.get('state') || 'maharashtra'
      const agreementType = searchParams.get('agreementType') || 'rent_agreement'
      const stampDuty = StampDutyService.calculateStampDuty(state, agreementType)
      return NextResponse.json({
        success: true,
        data: { stampDuty, state, agreementType },
      })
    }

    // Get default template
    if (action === 'default') {
      const template = await LegalTemplateService.getDefaultRentAgreementTemplate(jurisdiction || 'maharashtra')
      return NextResponse.json({
        success: true,
        data: { template },
      })
    }

    const templates = await LegalTemplateService.getTemplates(type || undefined, jurisdiction || undefined)

    return NextResponse.json({
      success: true,
      data: { templates },
    })
  } catch (error) {
    console.error('Get templates error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch templates' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, type, jurisdiction, content, variables, isDefault } = body

    if (!name || !type || !content) {
      return NextResponse.json(
        { success: false, error: { message: 'Name, type, and content are required' } },
        { status: 400 }
      )
    }

    const template = await LegalTemplateService.createTemplate({
      name,
      type,
      jurisdiction,
      content,
      variables,
      isDefault,
    })

    return NextResponse.json({
      success: true,
      data: { template },
    })
  } catch (error) {
    console.error('Create template error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to create template' } },
      { status: 500 }
    )
  }
}
