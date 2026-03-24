import { describe, it, expect, vi, beforeEach } from 'vitest';
import { simplifyDebts, generateUPILink } from '../settlement.service';

describe('Settlement Service', () => {
  describe('simplifyDebts', () => {
    it('should simplify simple debts between two users', () => {
      const balances = [
        { userId: 'u1', userName: 'User 1', userAvatar: '', balance: -1000 },
        { userId: 'u2', userName: 'User 2', userAvatar: '', balance: 1000 },
      ];

      const result = simplifyDebts(balances);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual(expect.objectContaining({
        debtorId: 'u1',
        creditorId: 'u2',
        amount: 1000,
      }));
    });

    it('should simplify complex circular debts (3 users)', () => {
      // U1 owes 500, U2 owes 500, U3 is owed 1000
      const balances = [
        { userId: 'u1', userName: 'U1', userAvatar: '', balance: -500 },
        { userId: 'u2', userName: 'U2', userAvatar: '', balance: -500 },
        { userId: 'u3', userName: 'U3', userAvatar: '', balance: 1000 },
      ];

      const result = simplifyDebts(balances);

      expect(result).toHaveLength(2);
      expect(result).toContainEqual(expect.objectContaining({ debtorId: 'u1', creditorId: 'u3', amount: 500 }));
      expect(result).toContainEqual(expect.objectContaining({ debtorId: 'u2', creditorId: 'u3', amount: 500 }));
    });
  });

  describe('generateUPILink', () => {
    it('should generate a correct UPI link with decimal conversion for amounts', () => {
      const link = generateUPILink('test@upi', 10050, 'Test User', 'Lunch');
      // 10050 cents = 100.50
      expect(link).toContain('am=100.50');
      expect(link).toContain('pa=test%40upi');
      expect(link).toContain('pn=Test+User');
    });
  });
});
