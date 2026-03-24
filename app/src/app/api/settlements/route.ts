// ============================================
// Rental Living OS - Settlements API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { 
  getSettlementSummary, 
  getUserSettlements, 
  getHomeBalances,
  getOptimalPaymentOrder,
  recalculateHomeBalances 
} from '@/lib/services/settlement.service';

// GET /api/settlements - Get settlement information
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const homeId = searchParams.get('homeId');
    const userId = searchParams.get('userId');
    const action = searchParams.get('action');

    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case 'summary':
        // Get full settlement summary for home
        result = await getSettlementSummary(homeId);
        break;

      case 'user':
        // Get settlements for specific user
        if (!userId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required for user settlements' } },
            { status: 400 }
          );
        }
        result = await getUserSettlements(homeId, userId);
        break;

      case 'balances':
        // Get all member balances
        result = await getHomeBalances(homeId);
        break;

      case 'payment_order':
        // Get optimal payment order for user
        if (!userId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required for payment order' } },
            { status: 400 }
          );
        }
        result = await getOptimalPaymentOrder(homeId, userId);
        break;

      default:
        // Default to full summary
        result = await getSettlementSummary(homeId);
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching settlements:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// POST /api/settlements - Recalculate balances (admin action)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { homeId, action, userId } = body;

    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
        { status: 400 }
      );
    }

    if (action === 'recalculate') {
      const balances = await recalculateHomeBalances(homeId);
      return NextResponse.json({ 
        success: true, 
        data: balances,
        message: 'Balances recalculated successfully' 
      });
    }

    return NextResponse.json(
      { success: false, error: { code: 'INVALID_ACTION', message: 'Invalid action specified' } },
      { status: 400 }
    );
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error processing settlement:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
