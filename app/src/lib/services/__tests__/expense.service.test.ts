import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createExpense } from '../expense.service';
import { db } from '../../db';

describe('Expense Service', () => {
  const mockUser = { id: 'user1', name: 'User 1' };
  const mockHomeId = 'home1';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create an expense with equal split and correct integer precision', async () => {
    const amount = 1000; // ₹1000 in decimal (Zod transforms to 100000 cents)
    const amountInCents = amount * 100;

    const members = [
      { user: { id: 'u1', name: 'U1' } },
      { user: { id: 'u2', name: 'U2' } },
    ];

    (db.homeMember.findMany as any).mockResolvedValue(members);
    (db.expense.create as any).mockResolvedValue({ id: 'e1', amount: amountInCents });

    const result = await createExpense('u1', {
      homeId: mockHomeId,
      amount: amountInCents, // Test with integer cents as expected by service
      description: 'Groceries',
      category: 'GROCERIES',
      splitType: 'EQUAL',
      splits: members.map(m => ({ userId: m.user.id, amount: amountInCents / 2 })),
    });

    expect(db.expense.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        amount: amountInCents,
        description: 'Groceries',
        splits: expect.objectContaining({
          createMany: expect.objectContaining({
            data: expect.arrayContaining([
              expect.objectContaining({ amountOwed: 50000 }),
            ]),
          }),
        }),
      }),
    }));

    expect(result).toBeDefined();
    expect(result.amount).toBe(amountInCents);
  });

  it('should handle decimal splits correctly by rounding to cents', async () => {
    const amount = 100; // ₹100
    const amountInCents = 10000;

    const members = [
      { user: { id: 'u1' } },
      { user: { id: 'u2' } },
      { user: { id: 'u3' } },
    ];

    (db.homeMember.findMany as any).mockResolvedValue(members);
    (db.expense.create as any).mockResolvedValue({ id: 'e1', amount: amountInCents });

    await createExpense('u1', {
      homeId: mockHomeId,
      amount: amountInCents,
      description: 'Split test',
      category: 'OTHERS',
      splitType: 'EQUAL',
      splits: members.map(m => ({ userId: m.user.id, amount: 0 })), // Service will recalculate
    });

    // 10000 / 3 = 3333.33... -> should be handled by integer math
    // In our implementation: Math.floor(totalInCents / membersCount)
    expect(db.expense.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        splits: expect.objectContaining({
          createMany: expect.objectContaining({
            data: expect.arrayContaining([
              expect.objectContaining({ amountOwed: 3333 }),
            ]),
          }),
        }),
      }),
    }));
  });
});
