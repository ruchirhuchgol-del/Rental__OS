// ============================================
// Rental Living OS - Expense Service
// Enterprise-grade expense management business logic
// ============================================

import { db } from '@/lib/db';
import type { 
  Expense, ExpenseSplit, ExpenseWithSplits, CreateExpenseInput,
  UpdateExpenseInput, ExpenseFilter, ExpenseCategory
} from '@/types';
import { logActivity, validateHomePermission } from './home.service';

// ============================================
// EXPENSE CRUD OPERATIONS
// ============================================

/**
 * Create a new expense with splits and update balances
 */
export async function createExpense(
  userId: string,
  input: CreateExpenseInput
): Promise<ExpenseWithSplits> {
  // Validate user is member of home
  await validateHomePermission(input.homeId, userId, ['OWNER', 'ADMIN', 'MEMBER']);

  // Calculate split amounts if EQUAL split
  let processedSplits = input.splits;
  
  if (input.splitType === 'EQUAL') {
    const splitCount = input.splits.length;
    const splitAmount = Math.floor(input.amount / splitCount);
    processedSplits = input.splits.map(s => ({
      ...s,
      amount: splitAmount,
    }));

    // Adjust last split to account for remainders (e.g., 1000 / 3 = 333 + 333 + 334)
    const totalSplit = processedSplits.reduce((sum, s) => sum + s.amount, 0);
    if (totalSplit !== input.amount) {
      processedSplits[processedSplits.length - 1].amount += input.amount - totalSplit;
    }
  } else if (input.splitType === 'PERCENTAGE') {
    processedSplits = input.splits.map(s => ({
      ...s,
      amount: Math.round((input.amount * (s.percentage || 0)) / 100),
    }));
    
    // Final integrity check for percentage splits
    const totalSplit = processedSplits.reduce((sum, s) => sum + s.amount, 0);
    if (totalSplit !== input.amount) {
      processedSplits[processedSplits.length - 1].amount += input.amount - totalSplit;
    }
  }

  // Create expense with splits in a transaction
  const expense = await db.$transaction(async (tx) => {
    // Create expense
    const newExpense = await tx.expense.create({
      data: {
        homeId: input.homeId,
        addedBy: userId,
        amount: input.amount,
        description: input.description,
        category: input.category,
        splitType: input.splitType,
        receiptUrl: input.receiptUrl,
        expenseDate: input.expenseDate || new Date(),
        isRecurring: input.isRecurring || false,
        recurrenceInterval: input.recurrenceInterval,
        splits: {
          createMany: {
            data: processedSplits.map(s => ({
              userId: s.userId,
              amountOwed: s.amount,
              percentage: s.percentage,
            })),
          },
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            phone: true,
            upiId: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                phone: true,
                upiId: true,
              },
            },
          },
        },
      },
    });

    // Update member balances
    for (const split of processedSplits) {
      // If the user paid, they get credited (others owe them)
      // If the user didn't pay, they get debited (they owe someone)
      
      if (split.userId === userId) {
        // User paid and is part of split
        // Their balance increases by (total - their share)
        const netAmount = input.amount - split.amount;
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: input.homeId,
              userId: userId,
            },
          },
          data: {
            balance: {
              increment: netAmount,
            },
          },
        });
      } else {
        // Other users owe their share
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: input.homeId,
              userId: split.userId,
            },
          },
          data: {
            balance: {
              decrement: split.amount,
            },
          },
        });
        
        // The payer's balance increases
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: input.homeId,
              userId: userId,
            },
          },
          data: {
            balance: {
              increment: split.amount,
            },
          },
        });
      }
    }

    return newExpense;
  });

  await logActivity(input.homeId, userId, 'created', 'expense', expense.id, undefined, {
    amount: input.amount,
    description: input.description,
  });

  return expense;
}

/**
 * Get expense by ID
 */
export async function getExpenseById(expenseId: string): Promise<ExpenseWithSplits | null> {
  return db.expense.findUnique({
    where: { id: expenseId },
    include: {
      creator: {
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          phone: true,
          upiId: true,
        },
      },
      splits: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              avatar: true,
              phone: true,
              upiId: true,
            },
          },
        },
      },
    },
  });
}

/**
 * Get expenses for a home with filtering and pagination
 */
export async function getExpenses(
  filter: ExpenseFilter,
  page: number = 1,
  limit: number = 20
): Promise<{ expenses: ExpenseWithSplits[]; total: number }> {
  const where: Record<string, unknown> = {
    homeId: filter.homeId,
    deletedAt: null,
  };

  if (filter.category) {
    where.category = filter.category;
  }

  if (filter.addedBy) {
    where.addedBy = filter.addedBy;
  }

  if (filter.startDate || filter.endDate) {
    where.expenseDate = {};
    if (filter.startDate) {
      (where.expenseDate as Record<string, unknown>).gte = filter.startDate;
    }
    if (filter.endDate) {
      (where.expenseDate as Record<string, unknown>).lte = filter.endDate;
    }
  }

  if (filter.minAmount || filter.maxAmount) {
    where.amount = {};
    if (filter.minAmount) {
      (where.amount as Record<string, unknown>).gte = filter.minAmount;
    }
    if (filter.maxAmount) {
      (where.amount as Record<string, unknown>).lte = filter.maxAmount;
    }
  }

  if (filter.search) {
    where.description = {
      contains: filter.search,
      mode: 'insensitive',
    };
  }

  const [expenses, total] = await Promise.all([
    db.expense.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            phone: true,
            upiId: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                phone: true,
                upiId: true,
              },
            },
          },
        },
      },
      orderBy: { expenseDate: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.expense.count({ where }),
  ]);

  return { expenses, total };
}

/**
 * Update an expense
 */
export async function updateExpense(
  expenseId: string,
  userId: string,
  input: UpdateExpenseInput
): Promise<ExpenseWithSplits> {
  const existingExpense = await db.expense.findUnique({
    where: { id: expenseId },
    include: { splits: true },
  });

  if (!existingExpense) {
    throw new Error('Expense not found');
  }

  // Only creator or admin can update
  if (existingExpense.addedBy !== userId) {
    await validateHomePermission(existingExpense.homeId, userId, ['OWNER', 'ADMIN']);
  }

  // If splits are being updated, we need to recalculate balances
  if (input.splits && input.amount) {
    return updateExpenseWithSplits(existingExpense, userId, input);
  }

  const expense = await db.expense.update({
    where: { id: expenseId },
    data: {
      ...input,
      expenseDate: input.expenseDate,
    },
    include: {
      creator: {
        select: {
          id: true,
          email: true,
          name: true,
          avatar: true,
          phone: true,
          upiId: true,
        },
      },
      splits: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              avatar: true,
              phone: true,
              upiId: true,
            },
          },
        },
      },
    },
  });

  await logActivity(existingExpense.homeId, userId, 'updated', 'expense', expenseId, existingExpense, expense);

  return expense;
}

/**
 * Update expense with new splits (recalculates balances)
 */
async function updateExpenseWithSplits(
  existingExpense: Expense & { splits: ExpenseSplit[] },
  userId: string,
  input: UpdateExpenseInput
): Promise<ExpenseWithSplits> {
  return db.$transaction(async (tx) => {
    // Reverse old balances
    for (const oldSplit of existingExpense.splits) {
      if (oldSplit.userId === existingExpense.addedBy) {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: existingExpense.homeId,
              userId: oldSplit.userId,
            },
          },
          data: {
            balance: {
              decrement: existingExpense.amount - oldSplit.amountOwed,
            },
          },
        });
      } else {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: existingExpense.homeId,
              userId: oldSplit.userId,
            },
          },
          data: {
            balance: {
              increment: oldSplit.amountOwed,
            },
          },
        });
      }
    }

    // Delete old splits
    await tx.expenseSplit.deleteMany({
      where: { expenseId: existingExpense.id },
    });

    // Calculate new splits
    const amount = input.amount!;
    let processedSplits = input.splits!;
    
    if (input.splitType === 'EQUAL' || existingExpense.splitType === 'EQUAL') {
      const splitCount = processedSplits.length;
      const splitAmount = Math.floor(amount / splitCount);
      processedSplits = processedSplits.map(s => ({
        ...s,
        amount: splitAmount,
      }));

      // Adjust last split for remainders
      const totalSplit = processedSplits.reduce((sum, s) => sum + s.amount, 0);
      if (totalSplit !== amount) {
        processedSplits[processedSplits.length - 1].amount += amount - totalSplit;
      }
    }

    // Create new splits and update balances
    const expense = await tx.expense.update({
      where: { id: existingExpense.id },
      data: {
        amount,
        description: input.description,
        category: input.category,
        splitType: input.splitType,
        splits: {
          createMany: {
            data: processedSplits.map(s => ({
              userId: s.userId,
              amountOwed: s.amount,
              percentage: s.percentage,
            })),
          },
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
            phone: true,
            upiId: true,
          },
        },
        splits: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
                avatar: true,
                phone: true,
                upiId: true,
              },
            },
          },
        },
      },
    });

    // Apply new balances
    for (const split of processedSplits) {
      if (split.userId === existingExpense.addedBy) {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: existingExpense.homeId,
              userId: split.userId,
            },
          },
          data: {
            balance: {
              increment: amount - split.amount,
            },
          },
        });
      } else {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: existingExpense.homeId,
              userId: split.userId,
            },
          },
          data: {
            balance: {
              decrement: split.amount,
            },
          },
        });
      }
    }

    return expense;
  });
}

/**
 * Soft delete an expense
 */
export async function deleteExpense(expenseId: string, userId: string): Promise<Expense> {
  const expense = await db.expense.findUnique({
    where: { id: expenseId },
    include: { splits: true },
  });

  if (!expense) {
    throw new Error('Expense not found');
  }

  // Only creator or admin can delete
  if (expense.addedBy !== userId) {
    await validateHomePermission(expense.homeId, userId, ['OWNER', 'ADMIN']);
  }

  // Reverse balances and soft delete
  const deletedExpense = await db.$transaction(async (tx) => {
    // Reverse balances
    for (const split of expense.splits) {
      if (split.userId === expense.addedBy) {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: expense.homeId,
              userId: split.userId,
            },
          },
          data: {
            balance: {
              decrement: expense.amount - split.amountOwed,
            },
          },
        });
      } else {
        await tx.homeMember.update({
          where: {
            homeId_userId: {
              homeId: expense.homeId,
              userId: split.userId,
            },
          },
          data: {
            balance: {
              increment: split.amountOwed,
            },
          },
        });
      }
    }

    return tx.expense.update({
      where: { id: expenseId },
      data: { deletedAt: new Date() },
    });
  });

  await logActivity(expense.homeId, userId, 'deleted', 'expense', expenseId, expense);

  return deletedExpense;
}

/**
 * Get expense statistics for a home
 */
export async function getExpenseStats(homeId: string): Promise<{
  totalAmount: number;
  totalCount: number;
  categoryBreakdown: { category: string; total: number; count: number }[];
}> {
  const expenses = await db.expense.findMany({
    where: { homeId, deletedAt: null },
    select: { amount: true, category: true },
  });

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalCount = expenses.length;

  const categoryMap = new Map<string, { total: number; count: number }>();
  for (const expense of expenses) {
    const existing = categoryMap.get(expense.category) || { total: 0, count: 0 };
    categoryMap.set(expense.category, {
      total: existing.total + expense.amount,
      count: existing.count + 1,
    });
  }

  const categoryBreakdown = Array.from(categoryMap.entries()).map(([category, data]) => ({
    category,
    ...data,
  }));

  return { totalAmount, totalCount, categoryBreakdown };
}
