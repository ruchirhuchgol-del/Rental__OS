// ============================================
// E-Signing & Legal Compliance Service
// Digital Signatures for Rent Agreements
// ============================================

import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'
import crypto from 'crypto'

// ============================================
// Types
// ============================================

export interface CreateESignDocumentInput {
  homeId?: string
  contractId?: string
  title: string
  type?: string
  description?: string
  templateId?: string
  templateData?: Record<string, any>
  signers: SignerInput[]
  validFrom?: Date
  validUntil?: Date
}

export interface SignerInput {
  userId: string
  signerName: string
  signerEmail?: string
  signerPhone?: string
  signerRole?: 'landlord' | 'tenant' | 'witness' | 'guarantor'
}

export interface SignDocumentInput {
  documentId: string
  userId: string
  signatureData?: string
  signatureUrl?: string
  aadhaarVerified?: boolean
  aadhaarHash?: string
  otpVerified?: boolean
  ipAddress?: string
  userAgent?: string
  geoLocation?: string
}

export interface LegalTemplateInput {
  name: string
  type: string
  jurisdiction?: string
  content: string
  variables?: string[]
  isDefault?: boolean
}

// ============================================
// Constants
// ============================================

const RENT_AGREEMENT_TEMPLATE = `
RENTAL AGREEMENT

This Rental Agreement is made and entered into on {{agreement_date}} at {{city}}.

BETWEEN

{{landlord_name}}, residing at {{landlord_address}} (hereinafter referred to as the "LANDLORD")

AND

{{tenant_name}}, residing at {{tenant_address}} (hereinafter referred to as the "TENANT")

WHEREAS the Landlord is the lawful owner of the premises situated at {{property_address}}.

NOW, THEREFORE, the parties agree as follows:

1. DEMISED PREMISES: The Landlord agrees to rent to the Tenant the premises located at {{property_address}}, {{city}}, {{state}} - {{pincode}}.

2. TERM: The term of this Agreement shall be for a period of {{lease_term_months}} months, commencing on {{start_date}} and ending on {{end_date}}.

3. RENT: The Tenant agrees to pay monthly rent of Rs. {{monthly_rent}} (Rupees {{monthly_rent_words}}), payable on or before the {{rent_due_day}} day of each month.

4. SECURITY DEPOSIT: The Tenant has paid a security deposit of Rs. {{security_deposit}} (Rupees {{security_deposit_words}}) to the Landlord.

5. UTILITIES: The Tenant shall be responsible for payment of electricity, water, gas, and internet charges as per actual consumption.

6. MAINTENANCE: The Landlord shall be responsible for structural repairs, while the Tenant shall maintain the premises in good condition.

7. NOTICE PERIOD: Either party may terminate this Agreement by giving {{notice_period_days}} days written notice.

8. LOCK-IN PERIOD: The Tenant shall not vacate the premises during the lock-in period of {{lock_in_months}} months from the date of commencement.

9. QUIET ENJOYMENT: The Tenant shall peacefully enjoy the premises without interruption from the Landlord.

10. GOVERNING LAW: This Agreement shall be governed by the laws of the State of {{state}}.

IN WITNESS WHEREOF, the parties have executed this Agreement on the date first above written.

LANDLORD: _________________________
Name: {{landlord_name}}
Date: {{landlord_sign_date}}

TENANT: _________________________
Name: {{tenant_name}}
Date: {{tenant_sign_date}}

WITNESS 1: _________________________
Name: {{witness1_name}}
Date: {{witness1_sign_date}}

WITNESS 2: _________________________
Name: {{witness2_name}}
Date: {{witness2_sign_date}}
`

const STATE_STAMP_DUTY: Record<string, number> = {
  maharashtra: 100,
  karnataka: 200,
  delhi: 100,
  tamil_nadu: 20,
  telangana: 100,
  gujarat: 100,
  uttar_pradesh: 100,
  west_bengal: 100,
  rajasthan: 100,
  madhya_pradesh: 100,
}

// ============================================
// E-Sign Document Operations
// ============================================

export const ESignDocumentService = {
  // Create e-sign document
  async createDocument(data: CreateESignDocumentInput) {
    // Create the document
    const document = await db.eSignDocument.create({
      data: {
        homeId: data.homeId,
        contractId: data.contractId,
        title: data.title,
        type: data.type || 'rent_agreement',
        description: data.description,
        templateId: data.templateId,
        templateData: data.templateData ? JSON.stringify(data.templateData) : null,
        status: 'DRAFT',
        validFrom: data.validFrom,
        validUntil: data.validUntil,
      },
    })

    // Create signer records
    for (const signer of data.signers) {
      await db.eSignSignature.create({
        data: {
          documentId: document.id,
          userId: signer.userId,
          signerName: signer.signerName,
          signerEmail: signer.signerEmail,
          signerPhone: signer.signerPhone,
          signerRole: signer.signerRole || 'tenant',
          status: 'pending',
        },
      })
    }

    // Create audit log
    await this.createAuditLog({
      documentId: document.id,
      action: 'created',
      actorType: 'system',
      details: JSON.stringify({ signerCount: data.signers.length }),
    })

    return this.getDocumentById(document.id)
  },

  // Get document by ID
  async getDocumentById(id: string) {
    const document = await db.eSignDocument.findUnique({
      where: { id },
      include: {
        signatures: {
          include: {
            document: true,
          },
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    })

    return document
  },

  // Get documents for a home
  async getDocumentsByHomeId(homeId: string) {
    const documents = await db.eSignDocument.findMany({
      where: { homeId },
      include: {
        signatures: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return documents
  },

  // Get documents for a user
  async getDocumentsForUser(userId: string) {
    const signatures = await db.eSignSignature.findMany({
      where: { userId },
      include: {
        document: {
          include: {
            signatures: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return signatures.map(s => s.document)
  },

  // Send for signatures
  async sendForSignatures(documentId: string) {
    const document = await db.eSignDocument.update({
      where: { id: documentId },
      data: { status: 'PENDING_SIGNATURES' },
    })

    // Create audit log
    await this.createAuditLog({
      documentId,
      action: 'sent_for_signatures',
      actorType: 'system',
    })

    return document
  },

  // Sign document
  async signDocument(data: SignDocumentInput) {
    const signature = await db.eSignSignature.findFirst({
      where: {
        documentId: data.documentId,
        userId: data.userId,
        status: 'pending',
      },
    })

    if (!signature) {
      throw new Error('Signature record not found or already signed')
    }

    // Update signature
    const updatedSignature = await db.eSignSignature.update({
      where: { id: signature.id },
      data: {
        status: 'signed',
        signedAt: new Date(),
        signatureData: data.signatureData,
        signatureUrl: data.signatureUrl,
        aadhaarVerified: data.aadhaarVerified || false,
        aadhaarHash: data.aadhaarHash,
        otpVerified: data.otpVerified || false,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        geoLocation: data.geoLocation,
      },
    })

    // Create audit log
    await this.createAuditLog({
      documentId: data.documentId,
      action: 'signed',
      actorId: data.userId,
      actorType: signature.signerRole,
      details: JSON.stringify({
        signerName: signature.signerName,
        aadhaarVerified: data.aadhaarVerified,
        otpVerified: data.otpVerified,
      }),
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
    })

    // Check if all signatures are complete
    await this.checkAndUpdateDocumentStatus(data.documentId)

    return updatedSignature
  },

  // Decline to sign
  async declineToSign(documentId: string, userId: string, reason?: string) {
    const signature = await db.eSignSignature.findFirst({
      where: {
        documentId,
        userId,
        status: 'pending',
      },
    })

    if (!signature) {
      throw new Error('Signature record not found')
    }

    const updatedSignature = await db.eSignSignature.update({
      where: { id: signature.id },
      data: {
        status: 'declined',
        declinedAt: new Date(),
        declineReason: reason,
      },
    })

    // Create audit log
    await this.createAuditLog({
      documentId,
      action: 'declined',
      actorId: userId,
      actorType: signature.signerRole,
      details: JSON.stringify({ reason }),
    })

    return updatedSignature
  },

  // Check and update document status
  async checkAndUpdateDocumentStatus(documentId: string) {
    const document = await db.eSignDocument.findUnique({
      where: { id: documentId },
      include: { signatures: true },
    })

    if (!document) return

    const allSigned = document.signatures.every(s => s.status === 'signed')
    const anyDeclined = document.signatures.some(s => s.status === 'declined')
    const someSigned = document.signatures.some(s => s.status === 'signed')

    let newStatus = document.status

    if (anyDeclined) {
      newStatus = 'CANCELLED'
    } else if (allSigned) {
      newStatus = 'COMPLETED'
    } else if (someSigned) {
      newStatus = 'PARTIALLY_SIGNED'
    }

    if (newStatus !== document.status) {
      await db.eSignDocument.update({
        where: { id: documentId },
        data: {
          status: newStatus as any,
          completedAt: newStatus === 'COMPLETED' ? new Date() : undefined,
        },
      })

      if (newStatus === 'COMPLETED') {
        await this.createAuditLog({
          documentId,
          action: 'completed',
          actorType: 'system',
        })
      }
    }
  },

  // Send reminder
  async sendReminder(documentId: string) {
    const document = await db.eSignDocument.update({
      where: { id: documentId },
      data: {
        remindersSent: { increment: 1 },
        lastReminderAt: new Date(),
      },
    })

    // Create audit log
    await this.createAuditLog({
      documentId,
      action: 'reminder_sent',
      actorType: 'system',
    })

    return document
  },

  // Cancel document
  async cancelDocument(documentId: string) {
    const document = await db.eSignDocument.update({
      where: { id: documentId },
      data: { status: 'CANCELLED' },
    })

    // Create audit log
    await this.createAuditLog({
      documentId,
      action: 'cancelled',
      actorType: 'system',
    })

    return document
  },

  // Create audit log
  async createAuditLog(data: {
    documentId: string
    action: string
    actorId?: string
    actorType?: string
    details?: string
    ipAddress?: string
    userAgent?: string
  }) {
    const log = await db.eSignAuditLog.create({
      data: {
        documentId: data.documentId,
        action: data.action,
        actorId: data.actorId,
        actorType: data.actorType,
        details: data.details,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    })

    return log
  },

  // Get document audit trail
  async getAuditTrail(documentId: string) {
    const logs = await db.eSignAuditLog.findMany({
      where: { documentId },
      orderBy: { createdAt: 'asc' },
    })

    return logs
  },
}

// ============================================
// Legal Template Operations
// ============================================

export const LegalTemplateService = {
  // Create template
  async createTemplate(data: LegalTemplateInput) {
    const template = await db.legalTemplate.create({
      data: {
        name: data.name,
        type: data.type,
        jurisdiction: data.jurisdiction || 'maharashtra',
        content: data.content,
        variables: data.variables ? JSON.stringify(data.variables) : null,
        isDefault: data.isDefault || false,
      },
    })

    return template
  },

  // Get templates
  async getTemplates(type?: string, jurisdiction?: string) {
    const where: Prisma.LegalTemplateWhereInput = { isActive: true }
    if (type) where.type = type
    if (jurisdiction) where.jurisdiction = jurisdiction

    const templates = await db.legalTemplate.findMany({
      where,
      orderBy: [
        { isDefault: 'desc' },
        { name: 'asc' },
      ],
    })

    return templates
  },

  // Get default rent agreement template
  async getDefaultRentAgreementTemplate(jurisdiction: string = 'maharashtra') {
    let template = await db.legalTemplate.findFirst({
      where: {
        type: 'rent_agreement',
        jurisdiction,
        isDefault: true,
      },
    })

    if (!template) {
      // Create default template if not exists
      template = await this.createTemplate({
        name: `Standard Rent Agreement - ${jurisdiction}`,
        type: 'rent_agreement',
        jurisdiction,
        content: RENT_AGREEMENT_TEMPLATE,
        variables: [
          'agreement_date', 'city', 'landlord_name', 'landlord_address',
          'tenant_name', 'tenant_address', 'property_address', 'state', 'pincode',
          'lease_term_months', 'start_date', 'end_date', 'monthly_rent',
          'monthly_rent_words', 'rent_due_day', 'security_deposit',
          'security_deposit_words', 'notice_period_days', 'lock_in_months',
          'witness1_name', 'witness2_name', 'landlord_sign_date',
          'tenant_sign_date', 'witness1_sign_date', 'witness2_sign_date',
        ],
        isDefault: true,
      })
    }

    return template
  },

  // Render template with data
  renderTemplate(template: string, data: Record<string, any>) {
    let rendered = template

    for (const [key, value] of Object.entries(data)) {
      const placeholder = `{{${key}}}`
      rendered = rendered.replace(new RegExp(placeholder, 'g'), String(value))
    }

    return rendered
  },
}

// ============================================
// Stamp Duty Operations
// ============================================

export const StampDutyService = {
  // Calculate stamp duty
  calculateStampDuty(state: string, agreementType: string = 'rent_agreement') {
    const normalizedState = state.toLowerCase().replace(/\s+/g, '_')
    return STATE_STAMP_DUTY[normalizedState] || 100
  },

  // Record stamp duty payment
  async recordStampDutyPayment(documentId: string, data: {
    amount: number
    stampPaperNumber: string
  }) {
    const document = await db.eSignDocument.update({
      where: { id: documentId },
      data: {
        stampDutyPaid: true,
        stampDutyAmount: data.amount,
        stampPaperNumber: data.stampPaperNumber,
      },
    })

    // Create audit log
    await ESignDocumentService.createAuditLog({
      documentId,
      action: 'stamp_duty_paid',
      actorType: 'system',
      details: JSON.stringify({
        amount: data.amount,
        stampPaperNumber: data.stampPaperNumber,
      }),
    })

    return document
  },
}

// ============================================
// Aadhaar eSign Operations
// ============================================

export const AadhaarESignService = {
  // Initiate Aadhaar eSign
  async initiateAadhaarESign(documentId: string, userId: string) {
    // Generate a unique transaction ID
    const transactionId = `TXN-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`

    // In production, this would integrate with Aadhaar eSign API
    // For now, we'll return a mock response

    return {
      transactionId,
      status: 'initiated',
      expiresIn: 600, // 10 minutes
      message: 'OTP sent to Aadhaar registered mobile number',
    }
  },

  // Verify Aadhaar OTP
  async verifyAadhaarOTP(documentId: string, userId: string, otp: string) {
    // In production, verify with Aadhaar API
    // For demo, accept any 6-digit OTP

    if (otp.length !== 6) {
      throw new Error('Invalid OTP format')
    }

    // Generate Aadhaar hash (simulated)
    const aadhaarHash = crypto
      .createHash('sha256')
      .update(`${userId}-${Date.now()}`)
      .digest('hex')

    // Sign the document
    const signature = await ESignDocumentService.signDocument({
      documentId,
      userId,
      aadhaarVerified: true,
      aadhaarHash,
      otpVerified: true,
    })

    return {
      success: true,
      signature,
      aadhaarHash,
    }
  },
}

// ============================================
// Document Generation
// ============================================

export const DocumentGenerationService = {
  // Generate rent agreement document
  async generateRentAgreement(data: {
    landlordName: string
    landlordAddress: string
    tenantName: string
    tenantAddress: string
    propertyAddress: string
    city: string
    state: string
    pincode: string
    leaseTermMonths: number
    startDate: Date
    endDate: Date
    monthlyRent: number
    securityDeposit: number
    rentDueDay: number
    noticePeriodDays: number
    lockInMonths: number
  }) {
    const template = await LegalTemplateService.getDefaultRentAgreementTemplate(data.state.toLowerCase())

    const numberToWords = (num: number): string => {
      const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']
      const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
      
      if (num < 10) return ones[num]
      if (num < 100) return `${tens[Math.floor(num / 10)]}${num % 10 ? ' ' + ones[num % 10] : ''}`
      if (num < 1000) return `${ones[Math.floor(num / 100)]} Hundred${num % 100 ? ' ' + numberToWords(num % 100) : ''}`
      if (num < 100000) return `${numberToWords(Math.floor(num / 1000))} Thousand${num % 1000 ? ' ' + numberToWords(num % 1000) : ''}`
      if (num < 10000000) return `${numberToWords(Math.floor(num / 100000))} Lakh${num % 100000 ? ' ' + numberToWords(num % 100000) : ''}`
      return num.toString()
    }

    const formatDateStr = (date: Date): string => {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date)
    }

    const templateData = {
      agreement_date: formatDateStr(new Date()),
      city: data.city,
      landlord_name: data.landlordName,
      landlord_address: data.landlordAddress,
      tenant_name: data.tenantName,
      tenant_address: data.tenantAddress,
      property_address: data.propertyAddress,
      state: data.state,
      pincode: data.pincode,
      lease_term_months: data.leaseTermMonths.toString(),
      start_date: formatDateStr(data.startDate),
      end_date: formatDateStr(data.endDate),
      monthly_rent: data.monthlyRent.toLocaleString('en-IN'),
      monthly_rent_words: numberToWords(data.monthlyRent),
      rent_due_day: data.rentDueDay.toString(),
      security_deposit: data.securityDeposit.toLocaleString('en-IN'),
      security_deposit_words: numberToWords(data.securityDeposit),
      notice_period_days: data.noticePeriodDays.toString(),
      lock_in_months: data.lockInMonths.toString(),
      witness1_name: '',
      witness2_name: '',
      landlord_sign_date: '',
      tenant_sign_date: '',
      witness1_sign_date: '',
      witness2_sign_date: '',
    }

    const content = LegalTemplateService.renderTemplate(template.content, templateData)

    return {
      content,
      templateId: template.id,
      variables: templateData,
    }
  },
}

export default {
  ESignDocumentService,
  LegalTemplateService,
  StampDutyService,
  AadhaarESignService,
  DocumentGenerationService,
}
