// ============================================
// Credit Score Integration Service
// Rent Payment History for Credit Building
// ============================================

import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

// ============================================
// Types
// ============================================

export interface CreditReportInput {
  userId: string
  bureau: 'CIBIL' | 'EQUIFAX' | 'EXPERIAN' | 'CRIF_HIGH_MARK'
  consentGiven: boolean
  consentIp?: string
}

export interface RentPaymentInput {
  userId: string
  homeId?: string
  paymentDate: Date
  amount: number
  dueDate: Date
  status?: 'on_time' | 'late' | 'partial' | 'missed'
  daysLate?: number
  verificationSource?: string
  paymentId?: string
}

export interface CreditScoreAnalysis {
  currentScore: number
  scoreRange: string
  factors: {
    positive: string[]
    negative: string[]
  }
  recommendations: string[]
  rentPaymentImpact: {
    reportedPayments: number
    onTimeRate: number
    estimatedImpact: number
  }
}

// ============================================
// Constants
// ============================================

const CREDIT_SCORE_RANGES = {
  EXCELLENT: { min: 750, max: 900, label: 'Excellent' },
  GOOD: { min: 700, max: 749, label: 'Good' },
  FAIR: { min: 650, max: 699, label: 'Fair' },
  POOR: { min: 300, max: 649, label: 'Poor' },
}

const BUREAU_CONFIGS = {
  CIBIL: {
    name: 'TransUnion CIBIL',
    minScore: 300,
    maxScore: 900,
    apiEndpoint: 'https://api.cibil.com/v2',
  },
  EQUIFAX: {
    name: 'Equifax India',
    minScore: 1,
    maxScore: 999,
    apiEndpoint: 'https://api.equifax.co.in/v1',
  },
  EXPERIAN: {
    name: 'Experian India',
    minScore: 300,
    maxScore: 850,
    apiEndpoint: 'https://api.experian.in/v1',
  },
  CRIF_HIGH_MARK: {
    name: 'CRIF High Mark',
    minScore: 300,
    maxScore: 900,
    apiEndpoint: 'https://api.crifhighmark.com/v1',
  },
}

// ============================================
// Credit Report Operations
// ============================================

export const CreditReportService = {
  // Request credit report from bureau
  async requestCreditReport(data: CreditReportInput) {
    // Check if user has consented
    if (!data.consentGiven) {
      throw new Error('Consent is required to fetch credit report')
    }

    // Create pending report record
    const report = await db.creditReport.create({
      data: {
        userId: data.userId,
        bureau: data.bureau,
        status: 'PENDING',
        consentGiven: true,
        consentAt: new Date(),
        consentIp: data.consentIp,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    })

    // In production, this would call the actual bureau API
    // For now, we'll simulate a response
    const simulatedScore = await this.simulateCreditScore(data.userId)

    // Update report with simulated data
    const updatedReport = await db.creditReport.update({
      where: { id: report.id },
      data: {
        status: 'COMPLETED',
        score: simulatedScore.score,
        scoreRange: simulatedScore.range,
        reportData: JSON.stringify(simulatedScore.reportData),
      },
    })

    return updatedReport
  },

  // Get user's credit reports
  async getCreditReports(userId: string) {
    const reports = await db.creditReport.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    })

    return reports
  },

  // Get latest credit score
  async getLatestCreditScore(userId: string) {
    const report = await db.creditReport.findFirst({
      where: {
        userId,
        status: 'COMPLETED',
        validUntil: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    })

    return report
  },

  // Simulate credit score (for demo purposes)
  async simulateCreditScore(userId: string) {
    // Get user's rent payment history
    const paymentHistory = await db.rentPaymentHistory.findMany({
      where: { userId },
      orderBy: { paymentDate: 'desc' },
      take: 24,
    })

    // Base score
    let score = 650

    // Adjust based on payment history
    if (paymentHistory.length > 0) {
      const onTimePayments = paymentHistory.filter(p => p.status === 'on_time').length
      const onTimeRate = onTimePayments / paymentHistory.length

      // Good payment history increases score
      if (onTimeRate >= 0.95) score += 80
      else if (onTimeRate >= 0.90) score += 60
      else if (onTimeRate >= 0.80) score += 30
      else if (onTimeRate < 0.50) score -= 50

      // More history = more trust
      if (paymentHistory.length >= 12) score += 20
      if (paymentHistory.length >= 24) score += 10
    }

    // Clamp score to valid range
    score = Math.max(300, Math.min(850, score))

    // Determine range
    let range = 'Poor'
    if (score >= 750) range = 'Excellent'
    else if (score >= 700) range = 'Good'
    else if (score >= 650) range = 'Fair'

    return {
      score,
      range,
      reportData: {
        paymentHistory: paymentHistory.slice(0, 6),
        accounts: [
          {
            type: 'Rent Payments',
            status: 'Active',
            reportedMonths: paymentHistory.length,
          },
        ],
        inquiries: [],
      },
    }
  },

  // Get credit score analysis
  async getCreditScoreAnalysis(userId: string): Promise<CreditScoreAnalysis> {
    const latestReport = await this.getLatestCreditScore(userId)
    const paymentHistory = await db.rentPaymentHistory.findMany({
      where: { userId },
    })

    const onTimePayments = paymentHistory.filter(p => p.status === 'on_time').length
    const reportedPayments = paymentHistory.filter(p => p.reportedToBureau).length
    const onTimeRate = paymentHistory.length > 0 
      ? onTimePayments / paymentHistory.length 
      : 0

    // Calculate estimated impact
    let estimatedImpact = 0
    if (reportedPayments >= 12 && onTimeRate >= 0.95) {
      estimatedImpact = 50 // Could improve score by up to 50 points
    } else if (reportedPayments >= 6 && onTimeRate >= 0.90) {
      estimatedImpact = 30
    }

    // Determine factors
    const positive: string[] = []
    const negative: string[] = []

    if (onTimeRate >= 0.95) {
      positive.push('Excellent on-time payment rate')
    } else if (onTimeRate >= 0.80) {
      positive.push('Good payment history')
    } else {
      negative.push('Late payments detected')
    }

    if (paymentHistory.length >= 12) {
      positive.push('Long payment history')
    } else {
      negative.push('Limited payment history')
    }

    const latePayments = paymentHistory.filter(p => p.status === 'late').length
    if (latePayments > 2) {
      negative.push(`${latePayments} late payments in recent history`)
    }

    // Generate recommendations
    const recommendations: string[] = []
    if (!latestReport) {
      recommendations.push('Fetch your credit report to understand your current score')
    }
    if (onTimeRate < 0.95) {
      recommendations.push('Set up payment reminders to avoid late payments')
    }
    if (reportedPayments < paymentHistory.length) {
      recommendations.push('Enroll in credit building to report all rent payments')
    }

    return {
      currentScore: latestReport?.score || 0,
      scoreRange: latestReport?.scoreRange || 'Unknown',
      factors: { positive, negative },
      recommendations,
      rentPaymentImpact: {
        reportedPayments,
        onTimeRate: Math.round(onTimeRate * 100),
        estimatedImpact,
      },
    }
  },
}

// ============================================
// Rent Payment History Operations
// ============================================

export const RentPaymentHistoryService = {
  // Record rent payment
  async recordRentPayment(data: RentPaymentInput) {
    // Calculate days late if not provided
    let daysLate = data.daysLate || 0
    let status = data.status || 'on_time'

    if (!data.status && data.dueDate && data.paymentDate) {
      const dueDate = new Date(data.dueDate)
      const paymentDate = new Date(data.paymentDate)
      const diffTime = paymentDate.getTime() - dueDate.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      if (diffDays > 0) {
        daysLate = diffDays
        status = diffDays <= 7 ? 'late' : 'missed'
      }
    }

    const payment = await db.rentPaymentHistory.create({
      data: {
        userId: data.userId,
        homeId: data.homeId,
        paymentDate: data.paymentDate,
        amount: data.amount,
        dueDate: data.dueDate,
        status,
        daysLate,
        verificationSource: data.verificationSource,
        paymentId: data.paymentId,
        isVerified: !!data.verificationSource,
      },
    })

    return payment
  },

  // Get payment history
  async getPaymentHistory(userId: string, limit = 24) {
    const history = await db.rentPaymentHistory.findMany({
      where: { userId },
      orderBy: { paymentDate: 'desc' },
      take: limit,
    })

    return history
  },

  // Get payment summary
  async getPaymentSummary(userId: string) {
    const history = await db.rentPaymentHistory.findMany({
      where: { userId },
    })

    const totalPayments = history.length
    const onTimePayments = history.filter(p => p.status === 'on_time').length
    const latePayments = history.filter(p => p.status === 'late').length
    const missedPayments = history.filter(p => p.status === 'missed').length
    const partialPayments = history.filter(p => p.status === 'partial').length
    const totalAmount = history.reduce((sum, p) => sum + p.amount, 0)
    const averageAmount = totalPayments > 0 ? totalAmount / totalPayments : 0

    return {
      totalPayments,
      onTimePayments,
      latePayments,
      missedPayments,
      partialPayments,
      onTimeRate: totalPayments > 0 
        ? Math.round((onTimePayments / totalPayments) * 100) 
        : 0,
      totalAmount,
      averageAmount,
    }
  },

  // Verify payment
  async verifyPayment(id: string, verificationSource: string) {
    const payment = await db.rentPaymentHistory.update({
      where: { id },
      data: {
        isVerified: true,
        verificationSource,
      },
    })

    return payment
  },
}

// ============================================
// Credit Building Subscription Operations
// ============================================

export const CreditBuildingService = {
  // Subscribe to credit building
  async subscribe(userId: string, planType: 'basic' | 'premium' = 'basic') {
    const existing = await db.creditBuildingSubscription.findUnique({
      where: { userId },
    })

    if (existing && existing.status === 'active') {
      throw new Error('Already subscribed to credit building')
    }

    const subscription = await db.creditBuildingSubscription.create({
      data: {
        userId,
        planType,
        status: 'active',
        reportingConsent: true,
        consentAt: new Date(),
      },
    })

    return subscription
  },

  // Get subscription status
  async getSubscription(userId: string) {
    const subscription = await db.creditBuildingSubscription.findUnique({
      where: { userId },
    })

    return subscription
  },

  // Pause subscription
  async pauseSubscription(userId: string) {
    const subscription = await db.creditBuildingSubscription.update({
      where: { userId },
      data: { status: 'paused' },
    })

    return subscription
  },

  // Resume subscription
  async resumeSubscription(userId: string) {
    const subscription = await db.creditBuildingSubscription.update({
      where: { userId },
      data: { status: 'active' },
    })

    return subscription
  },

  // Cancel subscription
  async cancelSubscription(userId: string) {
    const subscription = await db.creditBuildingSubscription.update({
      where: { userId },
      data: {
        status: 'cancelled',
        endDate: new Date(),
      },
    })

    return subscription
  },

  // Report payment to credit bureau
  async reportPaymentToBureau(paymentId: string) {
    const payment = await db.rentPaymentHistory.findUnique({
      where: { id: paymentId },
    })

    if (!payment) {
      throw new Error('Payment not found')
    }

    if (payment.reportedToBureau) {
      throw new Error('Payment already reported to bureau')
    }

    // Check if user has credit building subscription
    const subscription = await db.creditBuildingSubscription.findUnique({
      where: { userId: payment.userId },
    })

    if (!subscription || subscription.status !== 'active') {
      throw new Error('User is not subscribed to credit building')
    }

    // Create bureau submission record
    const batchId = `BATCH-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const submission = await db.creditBureauSubmission.create({
      data: {
        userId: payment.userId,
        bureau: 'CIBIL', // Default to CIBIL
        submissionType: 'rent_payment',
        batchId,
        submittedData: JSON.stringify({
          paymentDate: payment.paymentDate,
          amount: payment.amount,
          status: payment.status,
          daysLate: payment.daysLate,
        }),
        status: 'pending',
      },
    })

    // Update payment as reported
    await db.rentPaymentHistory.update({
      where: { id: paymentId },
      data: {
        reportedToBureau: true,
        reportedAt: new Date(),
        bureauReference: submission.id,
      },
    })

    // Update subscription stats
    await db.creditBuildingSubscription.update({
      where: { userId: payment.userId },
      data: {
        paymentsReported: { increment: 1 },
      },
    })

    // Simulate bureau acceptance
    setTimeout(async () => {
      await db.creditBureauSubmission.update({
        where: { id: submission.id },
        data: {
          status: 'accepted',
          acknowledgementId: `ACK-${Date.now()}`,
          processedAt: new Date(),
        },
      })
    }, 2000)

    return submission
  },

  // Bulk report payments to bureau
  async bulkReportToBureau(userId: string) {
    const unreportedPayments = await db.rentPaymentHistory.findMany({
      where: {
        userId,
        reportedToBureau: false,
        isVerified: true,
      },
    })

    const results = []
    for (const payment of unreportedPayments) {
      try {
        const result = await this.reportPaymentToBureau(payment.id)
        results.push({ paymentId: payment.id, success: true, result })
      } catch (error) {
        results.push({ paymentId: payment.id, success: false, error: (error as Error).message })
      }
    }

    return {
      total: unreportedPayments.length,
      reported: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      results,
    }
  },
}

export default {
  CreditReportService,
  RentPaymentHistoryService,
  CreditBuildingService,
}
