// ============================================
// Landlord Portal API
// GET /api/landlord - Get landlord profile and stats
// POST /api/landlord - Create landlord profile
// PATCH /api/landlord - Update landlord profile
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { LandlordService } from '@/lib/services/landlord.service'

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

    const landlord = await LandlordService.getLandlordByUserId(userId)
    
    if (!landlord) {
      return NextResponse.json(
        { success: true, data: { landlord: null, isLandlord: false } },
        { status: 200 }
      )
    }

    const stats = await LandlordService.getLandlordStats(userId)

    return NextResponse.json({
      success: true,
      data: {
        landlord,
        stats,
        isLandlord: true,
      },
    })
  } catch (error) {
    console.error('Get landlord error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch landlord data' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, businessName, gstNumber, panNumber, aadhaarNumber, bankAccountNumber, bankIfsc, bankName } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) {
      return NextResponse.json(
        { success: false, error: { message: 'User not found' } },
        { status: 404 }
      )
    }

    // Check if landlord already exists
    const existing = await db.landlord.findUnique({ where: { userId } })
    if (existing) {
      return NextResponse.json(
        { success: false, error: { message: 'Landlord profile already exists' } },
        { status: 400 }
      )
    }

    const landlord = await LandlordService.createLandlord({
      userId,
      businessName,
      gstNumber,
      panNumber,
      aadhaarNumber,
      bankAccountNumber,
      bankIfsc,
      bankName,
    })

    return NextResponse.json({
      success: true,
      data: { landlord },
    })
  } catch (error) {
    console.error('Create landlord error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to create landlord profile' } },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, ...updateData } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: 'User ID is required' } },
        { status: 400 }
      )
    }

    const landlord = await LandlordService.updateLandlord(userId, updateData)

    return NextResponse.json({
      success: true,
      data: { landlord },
    })
  } catch (error) {
    console.error('Update landlord error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to update landlord profile' } },
      { status: 500 }
    )
  }
}
