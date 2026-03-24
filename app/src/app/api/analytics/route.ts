// ============================================
// Rental Living OS - Analytics API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { getHomeAnalytics, getSpendingTrend, getSpendingInsights } from '@/lib/services/analytics.service';

// GET /api/analytics - Get analytics data
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const homeId = searchParams.get('homeId');
    const action = searchParams.get('action');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const groupBy = (searchParams.get('groupBy') as 'day' | 'week' | 'month') || 'month';

    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case 'trend':
        result = await getSpendingTrend(homeId);
        break;

      case 'insights':
        result = await getSpendingInsights(homeId);
        break;

      default:
        result = await getHomeAnalytics(homeId, {
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          groupBy,
        });
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
