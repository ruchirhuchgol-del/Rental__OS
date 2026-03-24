// ============================================
// Landlord Properties API
// GET /api/landlord/properties - Get properties
// POST /api/landlord/properties - Create property
// ============================================

import { NextRequest, NextResponse } from 'next/server'
import { PropertyService } from '@/lib/services/landlord.service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const landlordId = searchParams.get('landlordId')
    const city = searchParams.get('city')
    const status = searchParams.get('status')
    const type = searchParams.get('type')
    const minRent = searchParams.get('minRent')
    const maxRent = searchParams.get('maxRent')

    const properties = await PropertyService.getProperties({
      landlordId: landlordId || undefined,
      city: city || undefined,
      status: status || undefined,
      type: type || undefined,
      minRent: minRent ? parseFloat(minRent) : undefined,
      maxRent: maxRent ? parseFloat(maxRent) : undefined,
    })

    return NextResponse.json({
      success: true,
      data: { properties },
    })
  } catch (error) {
    console.error('Get properties error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to fetch properties' } },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { landlordId, name, type, description, address, city, state, pincode, landmark, latitude, longitude, totalUnits, bedrooms, bathrooms, areaSqFt, furnished, monthlyRent, securityDeposit, maintenanceFee, amenities, photos, videoUrl } = body

    if (!landlordId || !name || !address || !city || !state || !pincode || !monthlyRent) {
      return NextResponse.json(
        { success: false, error: { message: 'Missing required fields' } },
        { status: 400 }
      )
    }

    const property = await PropertyService.createProperty({
      landlordId,
      name,
      type,
      description,
      address,
      city,
      state,
      pincode,
      landmark,
      latitude,
      longitude,
      totalUnits,
      bedrooms,
      bathrooms,
      areaSqFt,
      furnished,
      monthlyRent,
      securityDeposit,
      maintenanceFee,
      amenities,
      photos,
      videoUrl,
    })

    return NextResponse.json({
      success: true,
      data: { property },
    })
  } catch (error) {
    console.error('Create property error:', error)
    return NextResponse.json(
      { success: false, error: { message: 'Failed to create property' } },
      { status: 500 }
    )
  }
}
