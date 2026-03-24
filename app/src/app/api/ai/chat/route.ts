// ============================================
// Rental Living OS - AI Chat Assistant API
// Conversational AI for expense management
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { chatWithAssistant, parseExpenseFromText, categorizeExpense } from '@/lib/ai/service';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Please login first' } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { message, homeId } = body;

    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_INPUT', message: 'Message is required' } },
        { status: 400 }
      );
    }

    // Get context for the AI
    let context = {
      userName: user.name || 'User',
      homeName: 'your home',
      userBalance: 0,
      totalExpenses: 0,
    };

    if (homeId) {
      const [home, memberData] = await Promise.all([
        db.home.findUnique({ where: { id: homeId } }),
        db.homeMember.findUnique({
          where: { homeId_userId: { homeId, userId: user.id } },
        }),
      ]);

      // Get this month's expenses
      const thisMonthStart = new Date();
      thisMonthStart.setDate(1);
      thisMonthStart.setHours(0, 0, 0, 0);

      const expenseAggregate = await db.expense.aggregate({
        where: { homeId, deletedAt: null, expenseDate: { gte: thisMonthStart } },
        _sum: { amount: true },
      });

      context = {
        userName: user.name || 'User',
        homeName: home?.name || 'your home',
        userBalance: memberData?.balance || 0,
        totalExpenses: expenseAggregate._sum.amount || 0,
      };
    }

    // Check if message looks like expense input
    const expenseKeywords = ['paid', 'bought', 'spent', 'purchased', 'bill', 'paid for', 'expense'];
    const looksLikeExpense = expenseKeywords.some(kw => 
      message.toLowerCase().includes(kw)
    ) && /\d+/.test(message);

    // Try to parse as expense first if it looks like one
    if (looksLikeExpense) {
      const parsed = await parseExpenseFromText(message);
      
      if (parsed && parsed.confidence > 0.6) {
        // Auto-categorize
        if (parsed.category === 'OTHERS') {
          parsed.category = await categorizeExpense(parsed.description, parsed.amount);
        }
        
        return NextResponse.json({
          success: true,
          data: {
            response: `I found an expense: ₹${parsed.amount} for "${parsed.description}" (${parsed.category}). Would you like me to add it?`,
            suggestions: ['Yes, add it', 'Change category', 'Cancel'],
            action: {
              type: 'add_expense',
              data: parsed,
            },
          },
        });
      }
    }

    // Regular chat
    const response = await chatWithAssistant(message, context);

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error('Error in AI chat:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to process message' } },
      { status: 500 }
    );
  }
}
