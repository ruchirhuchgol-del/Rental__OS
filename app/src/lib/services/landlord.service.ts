// ============================================
// Landlord Portal Service
// B2B Features for Property Management
// ============================================

import { db } from '@/lib/db'
import { Prisma } from '@prisma/client'

// ============================================
// Types
// ============================================

export interface CreateLandlordInput {
  userId: string
  businessName?: string
  gstNumber?: string
  panNumber?: string
  aadhaarNumber?: string
  bankAccountNumber?: string
  bankIfsc?: string
  bankName?: string
}

export interface UpdateLandlordInput {
  businessName?: string
  gstNumber?: string
  panNumber?: string
  aadhaarNumber?: string
  bankAccountNumber?: string
  bankIfsc?: string
  bankName?: string
  verificationDocuments?: string[]
}

export interface CreatePropertyInput {
  landlordId: string
  name: string
  type?: 'APARTMENT' | 'HOUSE' | 'PG' | 'HOSTEL' | 'VILLA' | 'COMMERCIAL'
  description?: string
  address: string
  city: string
  state: string
  pincode: string
  landmark?: string
  latitude?: number
  longitude?: number
  totalUnits?: number
  bedrooms?: number
  bathrooms?: number
  areaSqFt?: number
  furnished?: string
  monthlyRent: number
  securityDeposit?: number
  maintenanceFee?: number
  amenities?: string[]
  photos?: string[]
  videoUrl?: string
}

export interface PropertyQuery {
  landlordId?: string
  city?: string
  status?: string
  type?: string
  minRent?: number
  maxRent?: number
}

// ============================================
// Landlord Operations
// ============================================

export const LandlordService = {
  // Create landlord profile
  async createLandlord(data: CreateLandlordInput) {
    const landlord = await db.landlord.create({
      data: {
        userId: data.userId,
        businessName: data.businessName,
        gstNumber: data.gstNumber,
        panNumber: data.panNumber,
        aadhaarNumber: data.aadhaarNumber,
        bankAccountNumber: data.bankAccountNumber,
        bankIfsc: data.bankIfsc,
        bankName: data.bankName,
      },
      include: {
        user: true,
        properties: true,
      },
    })

    return landlord
  },

  // Get landlord by user ID
  async getLandlordByUserId(userId: string) {
    const landlord = await db.landlord.findUnique({
      where: { userId },
      include: {
        user: true,
        properties: {
          include: {
            units: true,
            maintenance: {
              where: { status: 'pending' },
              take: 5,
            },
          },
        },
        subscriptions: {
          where: { status: 'active' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        payouts: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    })

    return landlord
  },

  // Update landlord profile
  async updateLandlord(userId: string, data: UpdateLandlordInput) {
    const landlord = await db.landlord.update({
      where: { userId },
      data: {
        ...data,
        verificationDocuments: data.verificationDocuments 
          ? JSON.stringify(data.verificationDocuments) 
          : undefined,
        verificationStatus: data.verificationDocuments ? 'submitted' : undefined,
      },
    })

    return landlord
  },

  // Submit verification documents
  async submitVerification(userId: string, documents: string[]) {
    const landlord = await db.landlord.update({
      where: { userId },
      data: {
        verificationDocuments: JSON.stringify(documents),
        verificationStatus: 'submitted',
      },
    })

    return landlord
  },

  // Get landlord dashboard stats
  async getLandlordStats(userId: string) {
    const landlord = await db.landlord.findUnique({
      where: { userId },
      include: {
        properties: {
          include: {
            units: true,
          },
        },
      },
    })

    if (!landlord) return null

    // Calculate stats
    const totalProperties = landlord.properties.length
    const totalUnits = landlord.properties.reduce((sum, p) => sum + p.totalUnits, 0)
    const availableUnits = landlord.properties.reduce((sum, p) => sum + p.availableUnits, 0)
    const occupiedUnits = totalUnits - availableUnits
    const occupancyRate = totalUnits > 0 ? (occupiedUnits / totalUnits) * 100 : 0

    // Calculate monthly revenue
    const monthlyRevenue = landlord.properties.reduce((sum, p) => {
      const occupiedCount = p.totalUnits - p.availableUnits
      return sum + (occupiedCount * p.monthlyRent)
    }, 0)

    return {
      totalProperties,
      totalUnits,
      availableUnits,
      occupiedUnits,
      occupancyRate,
      monthlyRevenue,
      totalRevenue: landlord.totalRevenue,
      rating: landlord.rating,
      reviewCount: landlord.reviewCount,
      subscriptionPlan: landlord.subscriptionPlan,
      isVerified: landlord.isVerified,
    }
  },
}

// ============================================
// Property Operations
// ============================================

export const PropertyService = {
  // Create new property
  async createProperty(data: CreatePropertyInput) {
    const property = await db.property.create({
      data: {
        landlordId: data.landlordId,
        name: data.name,
        type: data.type || 'APARTMENT',
        description: data.description,
        address: data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        landmark: data.landmark,
        latitude: data.latitude,
        longitude: data.longitude,
        totalUnits: data.totalUnits || 1,
        availableUnits: data.totalUnits || 1,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        areaSqFt: data.areaSqFt,
        furnished: data.furnished || 'unfurnished',
        monthlyRent: data.monthlyRent,
        securityDeposit: data.securityDeposit,
        maintenanceFee: data.maintenanceFee,
        amenities: data.amenities ? JSON.stringify(data.amenities) : null,
        photos: data.photos ? JSON.stringify(data.photos) : null,
        videoUrl: data.videoUrl,
      },
      include: {
        landlord: true,
        units: true,
      },
    })

    // Create default units if multi-unit property
    if (data.totalUnits && data.totalUnits > 1) {
      const units = []
      for (let i = 1; i <= data.totalUnits; i++) {
        units.push({
          propertyId: property.id,
          unitNumber: `${String.fromCharCode(65 + Math.floor((i - 1) / 10))}-${String(i).padStart(3, '0')}`,
          monthlyRent: data.monthlyRent,
        })
      }
      await db.propertyUnit.createMany({ data: units })
    } else {
      // Create single unit
      await db.propertyUnit.create({
        data: {
          propertyId: property.id,
          unitNumber: 'A-001',
          monthlyRent: data.monthlyRent,
        },
      })
    }

    // Update landlord stats
    await db.landlord.update({
      where: { id: data.landlordId },
      data: { totalProperties: { increment: 1 } },
    })

    return property
  },

  // Get properties with filters
  async getProperties(query: PropertyQuery) {
    const where: Prisma.PropertyWhereInput = {}

    if (query.landlordId) where.landlordId = query.landlordId
    if (query.city) where.city = { contains: query.city, mode: 'insensitive' }
    if (query.status) where.status = query.status as any
    if (query.type) where.type = query.type as any
    if (query.minRent) where.monthlyRent = { gte: query.minRent }
    if (query.maxRent) where.monthlyRent = { ...(where.monthlyRent as any), lte: query.maxRent }

    const properties = await db.property.findMany({
      where,
      include: {
        landlord: {
          include: { user: true },
        },
        units: true,
        maintenance: {
          where: { status: 'pending' },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return properties
  },

  // Get property by ID
  async getPropertyById(id: string) {
    const property = await db.property.findUnique({
      where: { id },
      include: {
        landlord: {
          include: { user: true },
        },
        units: true,
        maintenance: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    return property
  },

  // Update property
  async updateProperty(id: string, data: Partial<CreatePropertyInput>) {
    const property = await db.property.update({
      where: { id },
      data: {
        ...data,
        amenities: data.amenities ? JSON.stringify(data.amenities) : undefined,
        photos: data.photos ? JSON.stringify(data.photos) : undefined,
      },
    })

    return property
  },

  // Delete property
  async deleteProperty(id: string) {
    const property = await db.property.delete({
      where: { id },
    })

    // Update landlord stats
    await db.landlord.update({
      where: { id: property.landlordId },
      data: { totalProperties: { decrement: 1 } },
    })

    return property
  },

  // Update unit occupancy
  async updateUnitOccupancy(unitId: string, data: {
    currentTenantId?: string
    leaseStart?: Date
    leaseEnd?: Date
    status?: string
  }) {
    const unit = await db.propertyUnit.update({
      where: { id: unitId },
      data: {
        ...data,
        status: data.status as any,
      },
    })

    // Update property available units count
    const property = await db.property.findUnique({
      where: { id: unit.propertyId },
      include: { units: true },
    })

    if (property) {
      const availableUnits = property.units.filter(u => u.status === 'AVAILABLE').length
      await db.property.update({
        where: { id: property.id },
        data: { availableUnits },
      })
    }

    return unit
  },
}

// ============================================
// Maintenance Operations
// ============================================

export const MaintenanceService = {
  // Create maintenance request
  async createMaintenanceRequest(data: {
    propertyId: string
    title: string
    description: string
    category: string
    priority?: string
    estimatedCost?: number
    scheduledDate?: Date
  }) {
    const maintenance = await db.propertyMaintenance.create({
      data: {
        propertyId: data.propertyId,
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority || 'normal',
        estimatedCost: data.estimatedCost,
        scheduledDate: data.scheduledDate,
      },
    })

    return maintenance
  },

  // Get maintenance requests
  async getMaintenanceRequests(propertyId?: string, status?: string) {
    const where: Prisma.PropertyMaintenanceWhereInput = {}
    if (propertyId) where.propertyId = propertyId
    if (status) where.status = status

    const requests = await db.propertyMaintenance.findMany({
      where,
      include: {
        property: true,
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' },
      ],
    })

    return requests
  },

  // Update maintenance status
  async updateMaintenanceStatus(id: string, data: {
    status: string
    actualCost?: number
    completedDate?: Date
    vendorName?: string
    vendorPhone?: string
    notes?: string
    afterPhotos?: string[]
  }) {
    const maintenance = await db.propertyMaintenance.update({
      where: { id },
      data: {
        status: data.status,
        actualCost: data.actualCost,
        completedDate: data.completedDate,
        vendorName: data.vendorName,
        vendorPhone: data.vendorPhone,
        notes: data.notes,
        afterPhotos: data.afterPhotos ? JSON.stringify(data.afterPhotos) : undefined,
      },
    })

    return maintenance
  },
}

// ============================================
// Subscription Operations
// ============================================

export const SubscriptionService = {
  // Create subscription
  async createSubscription(data: {
    landlordId: string
    plan: string
    amount: number
    startDate: Date
    endDate: Date
    razorpayOrderId?: string
  }) {
    const subscription = await db.landlordSubscription.create({
      data: {
        landlordId: data.landlordId,
        plan: data.plan as any,
        amount: data.amount,
        startDate: data.startDate,
        endDate: data.endDate,
        razorpayOrderId: data.razorpayOrderId,
      },
    })

    // Update landlord subscription
    await db.landlord.update({
      where: { id: data.landlordId },
      data: {
        subscriptionPlan: data.plan as any,
        subscriptionStart: data.startDate,
        subscriptionEnd: data.endDate,
      },
    })

    return subscription
  },

  // Get active subscription
  async getActiveSubscription(landlordId: string) {
    const subscription = await db.landlordSubscription.findFirst({
      where: {
        landlordId,
        status: 'active',
        endDate: { gte: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    })

    return subscription
  },

  // Cancel subscription
  async cancelSubscription(id: string) {
    const subscription = await db.landlordSubscription.update({
      where: { id },
      data: {
        status: 'cancelled',
        autoRenew: false,
      },
    })

    return subscription
  },
}

// ============================================
// Payout Operations
// ============================================

export const PayoutService = {
  // Create payout
  async createPayout(data: {
    landlordId: string
    amount: number
    periodStart: Date
    periodEnd: Date
    breakdown?: Record<string, number>
  }) {
    const payout = await db.landlordPayout.create({
      data: {
        landlordId: data.landlordId,
        amount: data.amount,
        periodStart: data.periodStart,
        periodEnd: data.periodEnd,
        breakdown: data.breakdown ? JSON.stringify(data.breakdown) : null,
      },
    })

    return payout
  },

  // Get payouts
  async getPayouts(landlordId: string) {
    const payouts = await db.landlordPayout.findMany({
      where: { landlordId },
      orderBy: { createdAt: 'desc' },
    })

    return payouts
  },

  // Update payout status
  async updatePayoutStatus(id: string, data: {
    status: string
    bankReference?: string
    utrNumber?: string
  }) {
    const payout = await db.landlordPayout.update({
      where: { id },
      data: {
        status: data.status,
        bankReference: data.bankReference,
        utrNumber: data.utrNumber,
        processedAt: data.status === 'completed' ? new Date() : undefined,
      },
    })

    return payout
  },
}

export default {
  LandlordService,
  PropertyService,
  MaintenanceService,
  SubscriptionService,
  PayoutService,
}
