/ ============================================
// Rental Living OS - Zod Validation Schemas
// Enterprise-grade input validation
// ============================================

import { z } from 'zod';

// ============================================
// ENUM SCHEMAS
// ============================================

export const memberRoleSchema = z.enum(['OWNER', 'ADMIN', 'MEMBER', 'GUEST']);
export const expenseCategorySchema = z.enum([
  'GROCERIES', 'UTILITIES', 'RENT', 'DINING', 'REPAIRS', 
  'INTERNET', 'ELECTRICITY', 'WATER', 'GAS', 'CLEANING', 
  'TRANSPORT', 'ENTERTAINMENT', 'OTHERS'
]);
export const splitTypeSchema = z.enum(['EQUAL', 'CUSTOM', 'PERCENTAGE', 'EXACT']);
export const paymentStatusSchema = z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED']);
export const paymentMethodSchema = z.enum(['UPI', 'RAZORPAY', 'CASH', 'BANK_TRANSFER', 'OTHER']);
export const contractStatusSchema = z.enum(['ACTIVE', 'EXPIRED', 'TERMINATED', 'PENDING_SIGNATURE', 'RENEWAL_DUE']);

// ============================================
// COMMON SCHEMAS
// ============================================

export const cuidSchema = z.string().cuid();
export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number');
export const upiIdSchema = z.string().regex(/^[\w.-]+@[\w]+$/, 'Invalid UPI ID');
export const amountSchema = z.number()
  .positive('Amount must be positive')
  .max(10000000, 'Amount exceeds maximum limit')
  .transform(val => Math.round(val * 100)); // Convert to cents/paise
export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
});

// ============================================
// USER SCHEMAS
// ============================================

export const createUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  phone: phoneSchema.optional(),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).optional(),
  avatar: z.string().url().optional(),
  upiId: upiIdSchema.optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  avatar: z.string().url().optional(),
  phone: phoneSchema.optional(),
  upiId: upiIdSchema.optional(),
  fcmToken: z.string().optional(),
});

export const userQuerySchema = paginationSchema.extend({
  search: z.string().optional(),
});

// ============================================
// HOME SCHEMAS
// ============================================

export const createHomeSchema = z.object({
  name: z.string().min(2, 'Home name must be at least 2 characters').max(100),
  description: z.string().max(500).optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode').optional(),
  type: z.string().default('apartment'),
  totalRooms: z.number().int().positive().optional(),
  monthlyRent: amountSchema.optional(),
  rentDueDate: z.number().int().min(1).max(31).optional(),
  securityDeposit: amountSchema.optional(),
  landlordName: z.string().max(100).optional(),
  landlordPhone: phoneSchema.optional(),
  landlordEmail: z.string().email().optional(),
});

export const updateHomeSchema = createHomeSchema.partial();

export const joinHomeSchema = z.object({
  inviteCode: z.string().min(1, 'Invite code is required'),
  nickname: z.string().max(50).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: memberRoleSchema,
});

// ============================================
// EXPENSE SCHEMAS
// ============================================

const splitItemSchema = z.object({
  userId: z.string().cuid(),
  amount: z.number().nonnegative().transform(val => Math.round(val * 100)), // Convert to cents
  percentage: z.number().min(0).max(100).optional(),
});

export const createExpenseSchema = z.object({
  homeId: z.string().cuid(),
  amount: amountSchema,
  description: z.string().min(1, 'Description is required').max(200),
  category: expenseCategorySchema.default('OTHERS'),
  splitType: splitTypeSchema.default('EQUAL'),
  splits: z.array(splitItemSchema).min(1, 'At least one split is required'),
  receiptUrl: z.string().url().optional(),
  expenseDate: z.coerce.date().optional(),
  isRecurring: z.boolean().default(false),
  recurrenceInterval: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
}).refine(
  (data) => {
    // Validate split amounts match total for custom/exact splits
    if (data.splitType === 'CUSTOM' || data.splitType === 'EXACT') {
      const totalSplit = data.splits.reduce((sum, s) => sum + s.amount, 0);
      // All amounts are now integers (cents), so we don't need small epsilon
      return totalSplit === data.amount;
    }
    // Validate percentage totals for percentage splits
    if (data.splitType === 'PERCENTAGE') {
      const totalPercentage = data.splits.reduce((sum, s) => sum + (s.percentage || 0), 0);
      return Math.abs(totalPercentage - 100) < 0.01;
    }
    return true;
  },
  {
    message: 'Split amounts must match total expense amount',
    path: ['splits'],
  }
);

export const updateExpenseSchema = z.object({
  amount: amountSchema.optional(),
  description: z.string().min(1).max(200).optional(),
  category: expenseCategorySchema.optional(),
  splitType: splitTypeSchema.optional(),
  splits: z.array(splitItemSchema).optional(),
  receiptUrl: z.string().url().optional(),
  expenseDate: z.coerce.date().optional(),
});

export const expenseQuerySchema = paginationSchema.extend({
  homeId: z.string().cuid(),
  category: expenseCategorySchema.optional(),
  addedBy: z.string().cuid().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  minAmount: z.number().positive().optional(),
  maxAmount: z.number().positive().optional(),
  search: z.string().optional(),
});

// ============================================
// PAYMENT SCHEMAS
// ============================================

export const createPaymentSchema = z.object({
  homeId: z.string().cuid(),
  toUserId: z.string().cuid(),
  amount: amountSchema,
  method: paymentMethodSchema.default('UPI'),
  notes: z.string().max(500).optional(),
  idempotencyKey: z.string().max(100).optional(),
});

export const upiPaymentSchema = z.object({
  homeId: z.string().cuid(),
  toUserId: z.string().cuid(),
  amount: amountSchema,
  upiId: upiIdSchema,
  notes: z.string().max(500).optional(),
});

export const paymentQuerySchema = paginationSchema.extend({
  homeId: z.string().cuid().optional(),
  status: paymentStatusSchema.optional(),
  method: paymentMethodSchema.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

// ============================================
// CONTRACT SCHEMAS
// ============================================

export const createContractSchema = z.object({
  homeId: z.string().cuid(),
  title: z.string().min(1, 'Title is required').max(200),
  type: z.string().default('rent_agreement'),
  documentUrl: z.string().url().optional(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  monthlyRent: amountSchema.optional(),
  securityDeposit: amountSchema.optional(),
  noticePeriodDays: z.number().int().positive().optional(),
  autoRenew: z.boolean().default(false),
  renewalReminderDays: z.number().int().positive().default(30),
});

export const updateContractSchema = createContractSchema.partial();

export const signContractSchema = z.object({
  contractId: z.string().cuid(),
  signatureData: z.string().optional(), // Base64 encoded image
});

// ============================================
// HOUSE RULES SCHEMAS
// ============================================

export const createHouseRuleSchema = z.object({
  homeId: z.string().cuid(),
  title: z.string().min(1, 'Title is required').max(200),
  content: z.string().min(1, 'Content is required').max(10000),
});

export const updateHouseRuleSchema = createHouseRuleSchema.partial().omit({ homeId: true });

// ============================================
// NOTIFICATION SCHEMAS
// ============================================

export const createNotificationSchema = z.object({
  userId: z.string().cuid(),
  type: z.enum([
    'EXPENSE_ADDED', 'PAYMENT_RECEIVED', 'PAYMENT_REMINDER',
    'SETTLEMENT_REQUEST', 'CONTRACT_EXPIRING', 'MEMBER_JOINED',
    'MEMBER_LEFT', 'RENT_DUE', 'SYSTEM'
  ]),
  title: z.string().min(1).max(200),
  message: z.string().min(1).max(1000),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  actionUrl: z.string().optional(),
});

// ============================================
// WEBHOOK SCHEMAS
// ============================================

export const razorpayWebhookSchema = z.object({
  event: z.string(),
  payload: z.record(z.unknown()),
  created_at: z.number().optional(),
});

// ============================================
// ANALYTICS SCHEMAS
// ============================================

export const analyticsQuerySchema = z.object({
  homeId: z.string().cuid(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  groupBy: z.enum(['day', 'week', 'month']).default('month'),
});

// ============================================
// EXPORT TYPES
// ============================================

export type CreateHomeInput = z.infer<typeof createHomeSchema>;
export type UpdateHomeInput = z.infer<typeof updateHomeSchema>;
export type JoinHomeInput = z.infer<typeof joinHomeSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type UpiPaymentInput = z.infer<typeof upiPaymentSchema>;
export type CreateContractInput = z.infer<typeof createContractSchema>;
export type SignContractInput = z.infer<typeof signContractSchema>;
export type CreateHouseRuleInput = z.infer<typeof createHouseRuleSchema>;
