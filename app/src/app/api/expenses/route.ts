// ============================================
// Rental Living OS - Expenses API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { createExpenseSchema, updateExpenseSchema, expenseQuerySchema } from '@/lib/validations';
import { 
  createExpense, 
  getExpenseById, 
  getExpenses, 
  updateExpense, 
  deleteExpense,
  getExpenseStats 
} from '@/lib/services/expense.service';
import { z } from 'zod';

// GET /api/expenses - Get expenses with filtering
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const expenseId = searchParams.get('expenseId');
    const homeId = searchParams.get('homeId');
    const statsOnly = searchParams.get('stats') === 'true';

    // Get single expense
    if (expenseId) {
      const expense = await getExpenseById(expenseId);
      
      if (!expense) {
        return NextResponse.json(
          { success: false, error: { code: 'EXPENSE_NOT_FOUND', message: 'Expense not found' } },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: expense });
    }

    // Get expense stats for home
    if (homeId && statsOnly) {
      const stats = await getExpenseStats(homeId);
      return NextResponse.json({ success: true, data: stats });
    }

    // Get expenses with filtering
    if (!homeId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_HOME_ID', message: 'Home ID is required' } },
        { status: 400 }
      );
    }

    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const filter = {
      homeId,
      category: searchParams.get('category') as any || undefined,
      addedBy: searchParams.get('addedBy') || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      minAmount: searchParams.get('minAmount') ? parseFloat(searchParams.get('minAmount')!) : undefined,
      maxAmount: searchParams.get('maxAmount') ? parseFloat(searchParams.get('maxAmount')!) : undefined,
      search: searchParams.get('search') || undefined,
    };

    const { expenses, total } = await getExpenses(filter, page, limit);

    return NextResponse.json({
      success: true,
      data: expenses,
      meta: {
        page,
        limit,
        total,
        hasMore: page * limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// POST /api/expenses - Create new expense
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, ...expenseData } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    const validated = createExpenseSchema.parse(expenseData);
    const expense = await createExpense(userId, validated);

    return NextResponse.json({ success: true, data: expense }, { status: 201 });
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
    console.error('Error creating expense:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// PATCH /api/expenses - Update expense
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { expenseId, userId, ...updates } = body;

    if (!expenseId || !userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_PARAMS', message: 'Expense ID and User ID are required' } },
        { status: 400 }
      );
    }

    const validated = updateExpenseSchema.parse(updates);
    const expense = await updateExpense(expenseId, userId, validated);

    return NextResponse.json({ success: true, data: expense });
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
    console.error('Error updating expense:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// DELETE /api/expenses - Soft delete expense
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const expenseId = searchParams.get('expenseId');
    const userId = searchParams.get('userId');

    if (!expenseId || !userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_PARAMS', message: 'Expense ID and User ID are required' } },
        { status: 400 }
      );
    }

    const expense = await deleteExpense(expenseId, userId);

    return NextResponse.json({ success: true, data: expense });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error deleting expense:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
