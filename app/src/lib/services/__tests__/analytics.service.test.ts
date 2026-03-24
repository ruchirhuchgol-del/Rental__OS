import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHomeAnalytics } from '../analytics.service';
import { db } from '../../db';

describe('Analytics Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should calculate correct total expenses from integer cents', async () => {
    const mockExpenses = [
      { id: '1', amount: 10000, category: 'RENT', expenseDate: new Date(), addedBy: 'u1', creator: { id: 'u1', name: 'U1', avatar: '' }, splits: [] },
      { id: '2', amount: 5000, category: 'GROCERIES', expenseDate: new Date(), addedBy: 'u2', creator: { id: 'u2', name: 'U2', avatar: '' }, splits: [] },
    ];

    (db.expense.findMany as any).mockResolvedValue(mockExpenses);
    (db.homeMember.findMany as any).mockResolvedValue([]);

    const result = await getHomeAnalytics('home1');

    expect(result.totalExpenses).toBe(15000);
    expect(result.averageExpense).toBe(7500);
  });

  it('should generate percentages correctly for categories', async () => {
    const mockExpenses = [
      { id: '1', amount: 8000, category: 'RENT', expenseDate: new Date(), addedBy: 'u1', creator: { id: 'u1' }, splits: [] },
      { id: '2', amount: 2000, category: 'OTHERS', expenseDate: new Date(), addedBy: 'u1', creator: { id: 'u1' }, splits: [] },
    ];

    (db.expense.findMany as any).mockResolvedValue(mockExpenses);
    (db.homeMember.findMany as any).mockResolvedValue([]);

    const result = await getHomeAnalytics('home1');

    const rentCategory = result.categoryBreakdown.find(c => c.category === 'RENT');
    expect(rentCategory?.percentage).toBe(80);
  });
});
