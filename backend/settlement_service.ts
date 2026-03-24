// ============================================
// Rental Living OS - Settlement Service
// Enterprise-grade debt simplification algorithm
// Splitwise-style settlement optimization
// ============================================

import { db } from '@/lib/db';
import type {
    SettlementSummary, SettlementTransaction, SimplifiedDebt,
    UserBalance
} from '@/types';

// ============================================
// DEBT SIMPLIFICATION ALGORITHM
// ============================================

/**
 * Simplify debts using greedy algorithm
 * Minimizes the number of transactions needed to settle all debts
 * 
 * Algorithm:
 * 1. Separate users into debtors (negative balance) and creditors (positive balance)
 * 2. Sort debtors by debt amount (highest first)
 * 3. Sort creditors by credit amount (highest first)
 * 4. Match largest debtor with largest creditor
 * 5. Repeat until all debts are settled
 */
export function simplifyDebts(balances: UserBalance[]): SimplifiedDebt[] {
  // Separate debtors and creditors
  const debtors: { userId: string; userName: string; userAvatar: string; amount: number }[] = [];
  const creditors: { userId: string; userName: string; userAvatar: string; amount: number }[] = [];

  for (const balance of balances) {
    if (balance.balance < 0) {
      debtors.push({
        userId: balance.userId,
        userName: balance.userName || 'Unknown',
        userAvatar: balance.userAvatar || '',
        amount: Math.abs(balance.balance),
      });
    } else if (balance.balance > 0) {
      creditors.push({
        userId: balance.userId,
        userName: balance.userName || 'Unknown',
        userAvatar: balance.userAvatar || '',
        amount: balance.balance,
      });
    }
    // Users with 0 balance are neither debtors nor creditors
  }

  // Sort by amount (descending) - greedy approach
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements: SimplifiedDebt[] = [];
  
  // Use two-pointer approach
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    
    // Amount to settle is the minimum of debtor's debt and creditor's credit
    const settlementAmount = Math.min(debtor.amount, creditor.amount);
    
    if (settlementAmount > 0.01) { // Ignore tiny amounts due to floating point
      settlements.push({
        debtorId: debtor.userId,
        debtorName: debtor.userName,
        debtorAvatar: debtor.userAvatar,
        creditorId: creditor.userId,
        creditorName: creditor.userName,
        creditorAvatar: creditor.userAvatar,
        amount: Math.round(settlementAmount * 100) / 100, // Round to 2 decimal places
      });
    }
    
    // Update remaining amounts
    debtor.amount -= settlementAmount;
    creditor.amount -= settlementAmount;
    
    // Move pointers if debt/credit is settled
    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return settlements;
}

// ============================================
// SETTLEMENT CALCULATIONS
// ============================================

/**
 * Get settlement summary for a home
 */
export async function getSettlementSummary(homeId: string): Promise<SettlementSummary> {
  // Get all active members with their balances
  const members = await db.homeMember.findMany({
    where: {
      homeId,
      isActive: true,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          avatar: true,
          upiId: true,
        },
      },
    },
  });

  const balances: UserBalance[] = members.map(m => ({
    userId: m.user.id,
    userName: m.user.name,
    userAvatar: m.user.avatar,
    balance: m.balance,
  }));

  // Calculate totals
  const totalOwed = balances
    .filter(b => b.balance < 0)
    .reduce((sum, b) => sum + Math.abs(b.balance), 0);
  
  const totalOwing = balances
    .filter(b => b.balance > 0)
    .reduce((sum, b) => sum + b.balance, 0);

  // Simplify debts
  const simplifiedDebts = simplifyDebts(balances);

  // Convert to transactions format
  const transactions: SettlementTransaction[] = simplifiedDebts.map(debt => ({
    from: debt.debtorId,
    fromName: debt.debtorName,
    fromAvatar: debt.debtorAvatar,
    to: debt.creditorId,
    toName: debt.creditorName,
    toAvatar: debt.creditorAvatar,
    amount: debt.amount,
  }));

  return {
    totalOwed,
    totalOwing,
    netBalance: totalOwing - totalOwed,
    transactions,
  };
}

/**
 * Get settlements for a specific user in a home
 */
export async function getUserSettlements(
  homeId: string,
  userId: string
): Promise<{
  owesTo: SettlementTransaction[];
  owedBy: SettlementTransaction[];
  netPosition: number;
}> {
  const summary = await getSettlementSummary(homeId);

  const owesTo = summary.transactions.filter(t => t.from === userId);
  const owedBy = summary.transactions.filter(t => t.to === userId);

  const totalOwes = owesTo.reduce((sum, t) => sum + t.amount, 0);
  const totalOwed = owedBy.reduce((sum, t) => sum + t.amount, 0);

  return {
    owesTo,
    owedBy,
    netPosition: totalOwed - totalOwes,
  };
}

/**
 * Get all balances for a home
 */
export async function getHomeBalances(homeId: string): Promise<UserBalance[]> {
  const members = await db.homeMember.findMany({
    where: {
      homeId,
      isActive: true,
    },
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

  return members.map(m => ({
    userId: m.user.id,
    userName: m.user.name,
    userAvatar: m.user.avatar,
    balance: m.balance,
  }));
}

/**
 * Generate UPI deep link for payment
 */
export function generateUPILink(
  upiId: string,
  amount: number,
  name: string,
  transactionNote: string
): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: name,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: transactionNote,
  });

  // Support multiple UPI apps
  const upiLink = `upi://pay?${params.toString()}`;
  
  return upiLink;
}

/**
 * Calculate the optimal payment order for a user
 * Returns payments in order of priority (highest amounts first)
 */
export async function getOptimalPaymentOrder(
  homeId: string,
  userId: string
): Promise<{
  payments: Array<{
    toUserId: string;
    toUserName: string;
    toUserAvatar: string;
    toUpiId: string | null;
    amount: number;
    upiLink: string;
  }>;
  totalToPay: number;
}> {
  const userSettlements = await getUserSettlements(homeId, userId);

  // Get UPI IDs for recipients
  const recipientIds = userSettlements.owesTo.map(t => t.to);
  const recipients = await db.user.findMany({
    where: { id: { in: recipientIds } },
    select: { id: true, name: true, avatar: true, upiId: true },
  });

  const recipientMap = new Map(recipients.map(r => [r.id, r]));

  const payments = userSettlements.owesTo.map(t => {
    const recipient = recipientMap.get(t.to);
    const upiLink = recipient?.upiId 
      ? generateUPILink(
          recipient.upiId,
          t.amount,
          recipient.name || 'Rental OS User',
          `Settlement - Rental Living OS`
        )
      : '';

    return {
      toUserId: t.to,
      toUserName: t.toName,
      toUserAvatar: t.toAvatar,
      toUpiId: recipient?.upiId || null,
      amount: t.amount,
      upiLink,
    };
  });

  return {
    payments,
    totalToPay: userSettlements.owesTo.reduce((sum, t) => sum + t.amount, 0),
  };
}

// ============================================
// BALANCE RECACULATION (for data consistency)
// ============================================

/**
 * Recalculate all balances for a home from scratch
 * Useful for data consistency checks or migrations
 */
export async function recalculateHomeBalances(homeId: string): Promise<UserBalance[]> {
  return db.$transaction(async (tx) => {
    // Get all active members
    const members = await tx.homeMember.findMany({
      where: { homeId, isActive: true },
    });

    // Reset all balances to 0
    await tx.homeMember.updateMany({
      where: { homeId },
      data: { balance: 0 },
    });

    // Get all non-deleted expenses
    const expenses = await tx.expense.findMany({
      where: { homeId, deletedAt: null },
      include: { splits: true },
    });

    // Recalculate balances
    for (const expense of expenses) {
      for (const split of expense.splits) {
        if (split.userId === expense.addedBy) {
          // Payer gets credited for (total - their share)
          await tx.homeMember.update({
            where: {
              homeId_userId: { homeId, userId: split.userId },
            },
            data: { balance: { increment: expense.amount - split.amountOwed } },
          });
        } else {
          // Non-payer gets debited for their share
          await tx.homeMember.update({
            where: {
              homeId_userId: { homeId, userId: split.userId },
            },
            data: { balance: { decrement: split.amountOwed } },
          });

          // Payer gets credited for this person's share
          await tx.homeMember.update({
            where: {
              homeId_userId: { homeId, userId: expense.addedBy },
            },
            data: { balance: { increment: split.amountOwed } },
          });
        }
      }
    }

    // Get updated balances
    const updatedMembers = await tx.homeMember.findMany({
      where: { homeId, isActive: true },
      include: {
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });

    return updatedMembers.map(m => ({
      userId: m.user.id,
      userName: m.user.name,
      userAvatar: m.user.avatar,
      balance: m.balance,
    }));
  });
}
