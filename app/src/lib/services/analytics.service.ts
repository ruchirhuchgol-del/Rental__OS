// ============================================
// Rental Living OS - Analytics Service
// Enterprise-grade financial analytics
// ============================================

import { db } from '@/lib/db';
import type { 
  AnalyticsData, MonthlySpending, CategoryBreakdown, 
  UserContribution, ExpenseCategory 
} from '@/types';

// ============================================
// ANALYTICS CALCULATIONS
// ============================================

/**
 * Get comprehensive analytics for a home
 */
export async function getHomeAnalytics(
  homeId: string,
  options?: {
    startDate?: Date;
    endDate?: Date;
    groupBy?: 'day' | 'week' | 'month';
  }
): Promise<AnalyticsData> {
  const startDate = options?.startDate || getDefaultStartDate();
  const endDate = options?.endDate || new Date();
  const groupBy = options?.groupBy || 'month';

  // Get all expenses in date range
  const expenses = await db.expense.findMany({
    where: {
      homeId,
      deletedAt: null,
      expenseDate: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      creator: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
      splits: true,
    },
  });

  // Get members
  const members = await db.homeMember.findMany({
    where: { homeId, isActive: true },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
  });

  // Calculate basic stats
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const expenseCount = expenses.length;
  const averageExpense = expenseCount > 0 ? totalExpenses / expenseCount : 0;

  // Monthly spending breakdown
  const monthlySpending = calculateMonthlySpending(expenses, groupBy);

  // Category breakdown
  const categoryBreakdown = calculateCategoryBreakdown(expenses, totalExpenses);

  // User contributions
  const userContributions = calculateUserContributions(expenses, members, totalExpenses);

  // Outstanding balance
  const outstandingBalance = members.reduce((sum, m) => {
    if (m.balance > 0) return sum + m.balance;
    return sum;
  }, 0);

  // Upcoming dues (recurring expenses)
  const upcomingDues = await calculateUpcomingDues(homeId);

  return {
    totalExpenses,
    expenseCount,
    averageExpense,
    monthlySpending,
    categoryBreakdown,
    userContributions,
    outstandingBalance,
    upcomingDues,
  };
}

/**
 * Calculate monthly spending breakdown
 */
function calculateMonthlySpending(
  expenses: Array<{ amount: number; expenseDate: Date }>,
  groupBy: 'day' | 'week' | 'month'
): MonthlySpending[] {
  const grouped = new Map<string, { total: number; count: number }>();

  for (const expense of expenses) {
    const key = getGroupKey(expense.expenseDate, groupBy);
    const existing = grouped.get(key) || { total: 0, count: 0 };
    grouped.set(key, {
      total: existing.total + expense.amount,
      count: existing.count + 1,
    });
  }

  return Array.from(grouped.entries())
    .map(([month, data]) => ({
      month,
      total: data.total,
      count: data.count,
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

/**
 * Get group key based on grouping
 */
function getGroupKey(date: Date, groupBy: 'day' | 'week' | 'month'): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  if (groupBy === 'day') {
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  if (groupBy === 'week') {
    const weekNumber = getWeekNumber(date);
    return `${year}-W${String(weekNumber).padStart(2, '0')}`;
  }
  
  return `${year}-${month}`;
}

/**
 * Get ISO week number
 */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/**
 * Calculate category breakdown
 */
function calculateCategoryBreakdown(
  expenses: Array<{ amount: number; category: string }>,
  totalExpenses: number
): CategoryBreakdown[] {
  const categories = new Map<string, { total: number; count: number }>();

  for (const expense of expenses) {
    const existing = categories.get(expense.category) || { total: 0, count: 0 };
    categories.set(expense.category, {
      total: existing.total + expense.amount,
      count: existing.count + 1,
    });
  }

  return Array.from(categories.entries())
    .map(([category, data]) => ({
      category: category as ExpenseCategory,
      total: data.total,
      count: data.count,
      percentage: totalExpenses > 0 ? (data.total / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

/**
 * Calculate user contributions
 */
function calculateUserContributions(
  expenses: Array<{
    amount: number;
    addedBy: string;
    creator: { id: string; name: string | null; avatar: string | null };
    splits: Array<{ userId: string; amountOwed: number }>;
  }>,
  members: Array<{
    userId: string;
    user: { id: string; name: string | null; avatar: string | null };
  }>,
  totalExpenses: number
): UserContribution[] {
  const contributions = new Map<string, {
    userId: string;
    userName: string | null;
    userAvatar: string | null;
    totalPaid: number;
    totalOwed: number;
  }>();

  // Initialize with all members
  for (const member of members) {
    contributions.set(member.userId, {
      userId: member.userId,
      userName: member.user.name,
      userAvatar: member.user.avatar,
      totalPaid: 0,
      totalOwed: 0,
    });
  }

  // Calculate contributions
  for (const expense of expenses) {
    // Add to payer's total paid
    const payer = contributions.get(expense.addedBy);
    if (payer) {
      payer.totalPaid += expense.amount;
    }

    // Add to each split participant's total owed
    for (const split of expense.splits) {
      const participant = contributions.get(split.userId);
      if (participant) {
        participant.totalOwed += split.amountOwed;
      }
    }
  }

  return Array.from(contributions.values())
    .map(c => ({
      ...c,
      contributionPercentage: totalExpenses > 0 ? (c.totalPaid / totalExpenses) * 100 : 0,
    }))
    .sort((a, b) => b.totalPaid - a.totalPaid);
}

/**
 * Calculate upcoming recurring dues
 */
async function calculateUpcomingDues(homeId: string): Promise<number> {
  const now = new Date();
  const nextMonth = new Date(now);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  const recurringExpenses = await db.expense.findMany({
    where: {
      homeId,
      isRecurring: true,
      deletedAt: null,
      nextDueDate: {
        gte: now,
        lte: nextMonth,
      },
    },
  });

  return recurringExpenses.reduce((sum, e) => sum + e.amount, 0);
}

/**
 * Get default start date (12 months ago)
 */
function getDefaultStartDate(): Date {
  const date = new Date();
  date.setMonth(date.getMonth() - 12);
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date;
}

// ============================================
// SPENDING TRENDS
// ============================================

/**
 * Get spending trend comparison
 */
export async function getSpendingTrend(
  homeId: string
): Promise<{
  thisMonth: number;
  lastMonth: number;
  percentChange: number;
  trend: 'up' | 'down' | 'stable';
}> {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

  const [thisMonthExpenses, lastMonthExpenses] = await Promise.all([
    db.expense.aggregate({
      where: {
        homeId,
        deletedAt: null,
        expenseDate: { gte: thisMonthStart },
      },
      _sum: { amount: true },
    }),
    db.expense.aggregate({
      where: {
        homeId,
        deletedAt: null,
        expenseDate: { gte: lastMonthStart, lte: lastMonthEnd },
      },
      _sum: { amount: true },
    }),
  ]);

  const thisMonth = thisMonthExpenses._sum.amount || 0;
  const lastMonth = lastMonthExpenses._sum.amount || 0;

  let percentChange = 0;
  if (lastMonth > 0) {
    percentChange = ((thisMonth - lastMonth) / lastMonth) * 100;
  }

  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (percentChange > 5) trend = 'up';
  else if (percentChange < -5) trend = 'down';

  return { thisMonth, lastMonth, percentChange, trend };
}

/**
 * Get spending insights
 */
export async function getSpendingInsights(homeId: string): Promise<string[]> {
  const analytics = await getHomeAnalytics(homeId);
  const insights: string[] = [];

  // Top spending category
  if (analytics.categoryBreakdown.length > 0) {
    const topCategory = analytics.categoryBreakdown[0];
    insights.push(
      `Your highest spending category is ${formatCategory(topCategory.category)} at ₹${(topCategory.total / 100).toLocaleString()} (${topCategory.percentage.toFixed(1)}% of total)`
    );
  }

  // Top contributor
  if (analytics.userContributions.length > 0) {
    const topContributor = analytics.userContributions[0];
    if (topContributor.contributionPercentage > 50) {
      insights.push(
        `${topContributor.userName || 'Someone'} contributes ${topContributor.contributionPercentage.toFixed(0)}% of all expenses`
      );
    }
  }

  // Outstanding balance alert
  if (analytics.outstandingBalance > 1000) {
    insights.push(
      `There's ₹${(analytics.outstandingBalance / 100).toLocaleString()} in outstanding settlements`
    );
  }

  // Spending trend
  const trend = await getSpendingTrend(homeId);
  if (trend.trend === 'up') {
    insights.push(
      `Spending is up ${Math.abs(trend.percentChange).toFixed(0)}% compared to last month`
    );
  } else if (trend.trend === 'down') {
    insights.push(
      `Good news! Spending is down ${Math.abs(trend.percentChange).toFixed(0)}% from last month`
    );
  }

  return insights;
}

/**
 * Format category name for display
 */
function formatCategory(category: string): string {
  return category
    .toLowerCase()
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
