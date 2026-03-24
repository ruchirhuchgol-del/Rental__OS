// ============================================
// Rental Living OS - AI Parse Expense API
// Natural Language Expense Parsing
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { parseExpenseFromText, categorizeExpense } from '@/lib/ai/service';
import { getSessionUser } from '@/lib/auth';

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
    const { text, autoCategorize = true } = body;

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { success: false, error: { code: 'INVALID_INPUT', message: 'Please provide text to parse' } },
        { status: 400 }
      );
    }

    // Parse expense from natural language
    const parsed = await parseExpenseFromText(text);

    if (!parsed) {
      return NextResponse.json({
        success: false,
        error: { code: 'PARSE_FAILED', message: 'Could not parse expense from text. Try being more specific like "paid 500 for electricity"' },
      }, { status: 400 });
    }

    // Auto-categorize if enabled and no category
    if (autoCategorize && parsed.category === 'OTHERS') {
      parsed.category = await categorizeExpense(parsed.description, parsed.amount);
    }

    return NextResponse.json({
      success: true,
      data: parsed,
      originalText: text,
    });
  } catch (error) {
    console.error('Error parsing expense:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to parse expense' } },
      { status: 500 }
    );
  }
}
