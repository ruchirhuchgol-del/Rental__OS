// ============================================
// Rental Living OS - AI Insights API
// Smart Spending Insights Generator
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { generateSpendingInsights, predictMonthlyExpense } from '@/lib/ai/service';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Please login first' } },
        { status: 401 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const homeId = searchParams.get('homeId');

    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
        { status: 400 }
      );
    }

    // Get spending data
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [thisMonthExpenses, lastMonthExpenses, members, recentExpenses] = await Promise.all([
      // This month's expenses
      db.expense.findMany({
        where: { homeId, deletedAt: null, expenseDate: { gte: thisMonthStart } },
        select: { amount: true, category: true },
      }),
      // Last month's expenses
      db.expense.findMany({
        where: { homeId, deletedAt: null, expenseDate: { gte: lastMonthStart, lte: lastMonthEnd } },
        select: { amount: true },
      }),
      // Members with balances
      db.homeMember.findMany({
        where: { homeId, isActive: true },
        include: { user: { select: { name: true } } },
      }),
      // Recent expenses for context
      db.expense.findMany({
        where: { homeId, deletedAt: null },
        select: { description: true, amount: true },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    // Calculate totals
    const totalThisMonth = thisMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalLastMonth = lastMonthExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Top categories
    const categoryTotals = new Map<string, number>();
    for (const expense of thisMonthExpenses) {
      categoryTotals.set(expense.category, (categoryTotals.get(expense.category) || 0) + expense.amount);
    }
    const topCategories = Array.from(categoryTotals.entries())
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Member contributions
    const memberContributions = members.map(m => ({
      name: m.user.name || 'User',
      amount: m.balance,
    }));

    // Outstanding settlements
    const outstanding = members
      .filter(m => m.balance < 0)
      .reduce((sum, m) => sum + Math.abs(m.balance), 0);

    // Generate AI insights
    const insights = await generateSpendingInsights({
      totalThisMonth,
      totalLastMonth,
      topCategories,
      memberContributions,
      outstanding,
      recentExpenses: recentExpenses.map(e => ({ description: e.description, amount: e.amount })),
    });

    // Get prediction if we have historical data
    let prediction = null;
    if (lastMonthExpenses.length > 0) {
      // Get 3 months of historical data
      const historicalData = await db.$queryRaw<Array<{ month: string; total: number }>>`
        SELECT 
          strftime('%Y-%m', "expenseDate") as month,
          SUM(amount) as total
        FROM expenses
        WHERE homeId = ${homeId} 
          AND deletedAt IS NULL
        GROUP BY strftime('%Y-%m', "expenseDate")
        ORDER BY month DESC
        LIMIT 6
      `;

      if (historicalData.length >= 2) {
        prediction = await predictMonthlyExpense(historicalData);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        insights,
        prediction,
        summary: {
          totalThisMonth,
          totalLastMonth,
          percentChange: totalLastMonth > 0 
            ? Math.round((totalThisMonth - totalLastMonth) / totalLastMonth * 100) 
            : 0,
          topCategories,
          outstanding,
        },
      },
    });
  } catch (error) {
    console.error('Error generating insights:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to generate insights' } },
      { status: 500 }
    );
  }
}
