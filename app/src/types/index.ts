// ============================================
// Rental Living OS - Type Definitions
// Enterprise-grade TypeScript types
// ============================================

import type { 
  User, Home, HomeMember, Expense, ExpenseSplit, 
  Payment, Contract, ContractSignature, HouseRule, 
  HouseRuleSignature, Notification, Activity 
} from '@prisma/client';

// ============================================
// ENUM EXPORTS
// ============================================

export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'GUEST';
export type ExpenseCategory = 'GROCERIES' | 'UTILITIES' | 'RENT' | 'DINING' | 'REPAIRS' | 'INTERNET' | 'ELECTRICITY' | 'WATER' | 'GAS' | 'CLEANING' | 'TRANSPORT' | 'ENTERTAINMENT' | 'OTHERS';
export type SplitType = 'EQUAL' | 'CUSTOM' | 'PERCENTAGE' | 'EXACT';
export type PaymentStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
export type PaymentMethod = 'UPI' | 'RAZORPAY' | 'CASH' | 'BANK_TRANSFER' | 'OTHER';
export type ContractStatus = 'ACTIVE' | 'EXPIRED' | 'TERMINATED' | 'PENDING_SIGNATURE' | 'RENEWAL_DUE';
export type NotificationType = 'EXPENSE_ADDED' | 'PAYMENT_RECEIVED' | 'PAYMENT_REMINDER' | 'SETTLEMENT_REQUEST' | 'CONTRACT_EXPIRING' | 'MEMBER_JOINED' | 'MEMBER_LEFT' | 'RENT_DUE' | 'SYSTEM';
export type HomeStatus = 'ACTIVE' | 'ARCHIVED' | 'SUSPENDED';

// ============================================
// ENTITY TYPES (Extended from Prisma)
// ============================================

export type { 
  User, Home, HomeMember, Expense, ExpenseSplit, 
  Payment, Contract, ContractSignature, HouseRule, 
  HouseRuleSignature, Notification, Activity 
};

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}

// ============================================
// USER TYPES
// ============================================

export interface UserPublic {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  phone: string | null;
  upiId: string | null;
}

export interface UserWithHomes extends User {
  homes: (HomeMember & { home: Home })[];
}

export interface UserBalance {
  userId: string;
  userName: string | null;
  userAvatar: string | null;
  balance: number; // Positive = owed money, Negative = owes money
}

// ============================================
// HOME TYPES
// ============================================

export interface HomeWithMembers extends Home {
  members: (HomeMember & { user: User })[];
}

export interface HomeSummary {
  id: string;
  name: string;
  memberCount: number;
  totalExpenses: number;
  userBalance: number;
  role: MemberRole;
}

export interface CreateHomeInput {
  name: string;
  description?: string;
  address?: string;
  city?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  rentDueDate?: number;
  landlordName?: string;
  landlordPhone?: string;
  landlordEmail?: string;
}

export interface JoinHomeInput {
  inviteCode: string;
  nickname?: string;
}

// ============================================
// EXPENSE TYPES
// ============================================

export interface ExpenseWithSplits extends Expense {
  creator: UserPublic;
  splits: (ExpenseSplit & { user: UserPublic })[];
}

export interface CreateExpenseInput {
  homeId: string;
  amount: number;
  description: string;
  category: ExpenseCategory;
  splitType: SplitType;
  splits: Array<{
    userId: string;
    amount: number;
    percentage?: number;
  }>;
  receiptUrl?: string;
  expenseDate?: Date;
  isRecurring?: boolean;
  recurrenceInterval?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

export interface UpdateExpenseInput {
  amount?: number;
  description?: string;
  category?: ExpenseCategory;
  splitType?: SplitType;
  splits?: Array<{
    userId: string;
    amount: number;
    percentage?: number;
  }>;
  receiptUrl?: string;
  expenseDate?: Date;
}

export interface ExpenseFilter {
  homeId: string;
  category?: ExpenseCategory;
  addedBy?: string;
  startDate?: Date;
  endDate?: Date;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
}

// ============================================
// SETTLEMENT TYPES
// ============================================

export interface SettlementTransaction {
  from: string;        // User ID
  fromName: string;    // User name
  fromAvatar: string;  // User avatar
  to: string;          // User ID
  toName: string;      // User name
  toAvatar: string;    // User avatar
  amount: number;
}

export interface SettlementSummary {
  totalOwed: number;     // Total amount user owes to others
  totalOwing: number;    // Total amount others owe to user
  netBalance: number;    // netBalance = totalOwing - totalOwed
  transactions: SettlementTransaction[];
}

export interface SimplifiedDebt {
  debtorId: string;
  debtorName: string;
  debtorAvatar: string;
  creditorId: string;
  creditorName: string;
  creditorAvatar: string;
  amount: number;
}

// ============================================
// PAYMENT TYPES
// ============================================

export interface CreatePaymentInput {
  homeId: string;
  toUserId: string;
  amount: number;
  method: PaymentMethod;
  notes?: string;
  idempotencyKey?: string;
}

export interface UpiPaymentInput {
  homeId: string;
  toUserId: string;
  amount: number;
  upiId: string;
  notes?: string;
}

export interface PaymentWithUsers extends Payment {
  fromUser: UserPublic;
  toUser: UserPublic;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
}

export interface RazorpayWebhookPayload {
  event: string;
  payload: {
    payment: {
      entity: {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        status: string;
        method: string;
      };
    };
  };
}

// ============================================
// CONTRACT TYPES
// ============================================

export interface ContractWithSignatures extends Contract {
  signatures: (ContractSignature & { user: UserPublic })[];
}

export interface CreateContractInput {
  homeId: string;
  title: string;
  type: string;
  documentUrl?: string;
  startDate: Date;
  endDate?: Date;
  monthlyRent?: number;
  securityDeposit?: number;
  noticePeriodDays?: number;
  autoRenew?: boolean;
  renewalReminderDays?: number;
}

export interface SignContractInput {
  contractId: string;
  signatureData?: string;
  ipAddress?: string;
  userAgent?: string;
}

// ============================================
// HOUSE RULES TYPES
// ============================================

export interface HouseRuleWithSignatures extends HouseRule {
  signatures: (HouseRuleSignature & { user: UserPublic })[];
}

export interface CreateHouseRuleInput {
  homeId: string;
  title: string;
  content: string;
}

// ============================================
// ANALYTICS TYPES
// ============================================

export interface MonthlySpending {
  month: string;
  total: number;
  count: number;
}

export interface CategoryBreakdown {
  category: ExpenseCategory;
  total: number;
  count: number;
  percentage: number;
}

export interface UserContribution {
  userId: string;
  userName: string | null;
  userAvatar: string | null;
  totalPaid: number;
  totalOwed: number;
  contributionPercentage: number;
}

export interface AnalyticsData {
  totalExpenses: number;
  expenseCount: number;
  averageExpense: number;
  monthlySpending: MonthlySpending[];
  categoryBreakdown: CategoryBreakdown[];
  userContributions: UserContribution[];
  outstandingBalance: number;
  upcomingDues: number;
}

// ============================================
// NOTIFICATION TYPES
// ============================================

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType?: string;
  entityId?: string;
  actionUrl?: string;
}

// ============================================
// ACTIVITY LOG TYPES
// ============================================

export interface CreateActivityInput {
  homeId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface ActivityWithUser extends Activity {
  user: UserPublic;
}

// ============================================
// SOCKET EVENT TYPES
// ============================================

export interface SocketEvents {
  // Client -> Server
  join_home: (homeId: string) => void;
  leave_home: (homeId: string) => void;
  
  // Server -> Client
  expense_added: (expense: ExpenseWithSplits) => void;
  expense_updated: (expense: ExpenseWithSplits) => void;
  expense_deleted: (expenseId: string) => void;
  payment_initiated: (payment: PaymentWithUsers) => void;
  payment_completed: (payment: PaymentWithUsers) => void;
  member_joined: (member: HomeMember & { user: UserPublic }) => void;
  member_left: (memberId: string) => void;
  settlement_updated: (settlements: SettlementSummary) => void;
  notification: (notification: Notification) => void;
  analytics_updated: (analytics: AnalyticsData) => void;
}

// ============================================
// UTILITY TYPES
// ============================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] };

export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};
