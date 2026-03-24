// ============================================
// Rental Living OS - Homes API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createHomeSchema, joinHomeSchema, updateHomeSchema } from '@/lib/validations';
import { 
  createHome, 
  getHomeById, 
  getUserHomes, 
  updateHome,
  joinHome,
  leaveHome,
  regenerateInviteCode,
  isHomeMember,
  HomeWithMembers
} from '@/lib/services/home.service';
import { z } from 'zod';

// GET /api/homes - Get user's homes
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');
    const homeId = searchParams.get('homeId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    // Get single home if homeId provided
    if (homeId) {
      const home = await getHomeById(homeId);
      
      if (!home) {
        return NextResponse.json(
          { success: false, error: { code: 'HOME_NOT_FOUND', message: 'Home not found' } },
          { status: 404 }
        );
      }

      // Check if user is member
      const memberCheck = await isHomeMember(homeId, userId);
      if (!memberCheck) {
        return NextResponse.json(
          { success: false, error: { code: 'FORBIDDEN', message: 'You are not a member of this home' } },
          { status: 403 }
        );
      }

      return NextResponse.json({ success: true, data: home, members: home.members });
    }

    // Get all homes for user
    const homes = await getUserHomes(userId);
    return NextResponse.json({ success: true, data: homes });
  } catch (error) {
    console.error('Error fetching homes:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// POST /api/homes - Create new home
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, ...homeData } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    const validated = createHomeSchema.parse(homeData);
    const home = await createHome(userId, validated);

    return NextResponse.json({ success: true, data: home }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.errors } },
        { status: 400 }
      );
    }
    console.error('Error creating home:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// PATCH /api/homes - Update home or manage members
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, homeId, action, ...data } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case 'join':
        result = await joinHome(userId, joinHomeSchema.parse(data));
        break;
      
      case 'leave':
        if (!homeId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
            { status: 400 }
          );
        }
        result = await leaveHome(homeId, userId);
        break;
      
      case 'regenerate_invite':
        if (!homeId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
            { status: 400 }
          );
        }
        result = await regenerateInviteCode(homeId, userId);
        break;

      case 'update':
        if (!homeId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
            { status: 400 }
          );
        }
        result = await updateHome(homeId, userId, updateHomeSchema.parse(data));
        break;

      default:
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_ACTION', message: 'Invalid action specified' } },
          { status: 400 }
        );
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.errors } },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error updating home:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
