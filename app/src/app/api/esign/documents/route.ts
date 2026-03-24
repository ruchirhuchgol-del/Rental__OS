// ============================================
// E-Sign Documents API
// GET /api/esign/documents - Get documents
// POST /api/esign/documents - Create document
// PATCH /api/esign/documents - Sign/cancel document
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { ESignDocumentService, DocumentGenerationService } from '@/lib/services/esign.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const documentId = searchParams.get('documentId')
    const homeId = searchParams.get('homeId')
    const userId = searchParams.get('userId')
    const action = searchParams.get('action')

    // Get single document
    if (documentId) {
      const document = await ESignDocumentService.getDocumentById(documentId)
      if (!document) {
        return NextResponse.json(
          { success: false, error: { message: 'Document not found' } },
          { status: 404 }
        )
      }
      return NextResponse.json({
        success: true,
        data: { document },
      })
    }

    // Get audit trail
    if (action === 'audit' && documentId) {
      const auditTrail = await ESignDocumentService.getAuditTrail(documentId)
      return NextResponse.json({
        success: true,
        data: { auditTrail },
      })
    }

    // Get documents by home
    if (homeId) {
      const documents = await ESignDocumentService.getDocumentsByHomeId(homeId)
      return NextResponse.json({
        success: true,
        data: { documents },
      })
    }

    // Get documents for user
    if (userId) {
      const documents = await ESignDocumentService.getDocumentsForUser(userId)
      return NextResponse.json({
        success: true,
        data: { documents },
      })
    }

    return NextResponse.json(
      { success: false, error: { message: 'Document ID, home ID, or user ID is required' } },
      { status: 400 }
    )
  } catch (error) {
    console.error('Get document error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch document' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, ...data } = body

    // Generate rent agreement
    if (action === 'generate') {
      const document = await DocumentGenerationService.generateRentAgreement(data)
      return NextResponse.json({
        success: true,
        data: { document },
      })
    }

    // Create e-sign document
    const { homeId, contractId, title, type, description, templateId, templateData, signers, validFrom, validUntil } = data

    if (!title || !signers || signers.length === 0) {
      return NextResponse.json(
        { success: false, error: { message: 'Title and signers are required' } },
        { status: 400 }
      )
    }

    const document = await ESignDocumentService.createDocument({
      homeId,
      contractId,
      title,
      type,
      description,
      templateId,
      templateData,
      signers,
      validFrom: validFrom ? new Date(validFrom) : undefined,
      validUntil: validUntil ? new Date(validUntil) : undefined,
    })

    return NextResponse.json({
      success: true,
      data: { document },
    })
  } catch (error) {
    console.error('Create document error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to create document' } },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, documentId, userId, signatureData, signatureUrl, aadhaarVerified, otp, reason, ipAddress, userAgent, geoLocation } = body

    if (!documentId) {
      return NextResponse.json(
        { success: false, error: { message: 'Document ID is required' } },
        { status: 400 }
      )
    }

    switch (action) {
      case 'send':
        const sentDoc = await ESignDocumentService.sendForSignatures(documentId)
        return NextResponse.json({ success: true, data: { document: sentDoc } })

      case 'sign':
        if (!userId) {
          return NextResponse.json(
            { success: false, error: { message: 'User ID is required for signing' } },
            { status: 400 }
          )
        }
        const signed = await ESignDocumentService.signDocument({
          documentId,
          userId,
          signatureData,
          signatureUrl,
          aadhaarVerified,
          ipAddress,
          userAgent,
          geoLocation,
        })
        return NextResponse.json({ success: true, data: { signature: signed } })

      case 'decline':
        if (!userId) {
          return NextResponse.json(
            { success: false, error: { message: 'User ID is required' } },
            { status: 400 }
          )
        }
        const declined = await ESignDocumentService.declineToSign(documentId, userId, reason)
        return NextResponse.json({ success: true, data: { signature: declined } })

      case 'remind':
        const reminded = await ESignDocumentService.sendReminder(documentId)
        return NextResponse.json({ success: true, data: { document: reminded } })

      case 'cancel':
        const cancelled = await ESignDocumentService.cancelDocument(documentId)
        return NextResponse.json({ success: true, data: { document: cancelled } })

      default:
        return NextResponse.json(
          { success: false, error: { message: 'Invalid action' } },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Update document error:', error)
    return NextResponse.json(
      { success: false, error: { message: (error as Error).message || 'Failed to update document' } },
      { status: 500 }
    )
  }
}
