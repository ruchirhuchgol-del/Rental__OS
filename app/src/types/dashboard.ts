// ============================================
// Rental Living OS - Dashboard Types
// ============================================

export interface User {
  id: string;
  email: string | null;
  name: string | null;
  phone: string | null;
  avatar: string | null;
  upiId: string | null;
}

export interface HomeSummary {
  id: string;
  name: string;
  memberCount: number;
  totalExpenses: number;
  userBalance: number;
  role: string;
}

export interface Member {
  id: string;
  user: User;
  balance: number;
  role: string;
}

export interface Expense {
  id: string;
  amount: number;
  description: string;
  category: string;
  expenseDate: Date | string;
  creator: User;
  splits: Array<{ user: User; amountOwed: number }>;
}

export interface Settlement {
  from: string;
  fromName: string;
  fromAvatar: string;
  to: string;
  toName: string;
  toAvatar: string;
  amount: number;
}

export interface AIInsight {
  type: 'warning' | 'tip' | 'achievement' | 'prediction';
  title: string;
  message: string;
  actionable?: boolean;
  action?: string;
}

export interface ParsedExpense {
  amount: number;
  description: string;
  category: string;
  confidence: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  action?: {
    type: 'add_expense';
    data: ParsedExpense;
  };
}

// Landlord Types
export interface Landlord {
  id: string;
  businessName: string | null;
  gstNumber: string | null;
  isVerified: boolean;
  subscriptionPlan: string;
  totalProperties: number;
  totalTenants: number;
  totalRevenue: number;
  rating: number;
}

export interface Property {
  id: string;
  name: string;
  type: string;
  address: string;
  city: string;
  monthlyRent: number;
  status: string;
  totalUnits: number;
  availableUnits: number;
}

// Credit Types
export interface CreditReport {
  id: string;
  bureau: string;
  score: number | null;
  scoreRange: string | null;
  status: string;
  createdAt: string;
}

export interface RentPayment {
  id: string;
  paymentDate: string;
  amount: number;
  dueDate: string;
  status: string;
  daysLate: number;
  reportedToBureau: boolean;
}

export interface CreditSubscription {
  id: string;
  status: string;
  planType: string;
  paymentsReported: number;
  scoreImprovement: number;
}

// E-Sign Types
export interface ESignDocument {
  id: string;
  title: string;
  type: string;
  status: string;
  createdAt: string;
  signatures: Array<{
    id: string;
    userId: string;
    signerName: string;
    signerRole: string;
    status: string;
    signedAt: string | null;
  }>;
}
