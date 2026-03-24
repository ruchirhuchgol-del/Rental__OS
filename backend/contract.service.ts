// ============================================
// Rental Living OS - Contract Service
// Enterprise-grade contract and document management
// ============================================

import { db } from '@/lib/db';
import type {
    Contract, ContractWithSignatures, CreateContractInput,
    HouseRule, HouseRuleWithSignatures, SignContractInput
} from '@/types';
import { logActivity, validateHomePermission } from './home.service';

// ============================================
// CONTRACT MANAGEMENT
// ============================================

/**
 * Create a new contract
 */
export async function createContract(
  userId: string,
  input: CreateContractInput
): Promise<Contract> {
  await validateHomePermission(input.homeId, userId, ['OWNER', 'ADMIN']);

  const contract = await db.contract.create({
    data: {
      homeId: input.homeId,
      title: input.title,
      type: input.type,
      documentUrl: input.documentUrl,
      startDate: input.startDate,
      endDate: input.endDate,
      monthlyRent: input.monthlyRent,
      securityDeposit: input.securityDeposit,
      noticePeriodDays: input.noticePeriodDays,
      autoRenew: input.autoRenew || false,
      renewalReminderDays: input.renewalReminderDays || 30,
      status: 'PENDING_SIGNATURE',
    },
  });

  await logActivity(input.homeId, userId, 'created', 'contract', contract.id);

  return contract;
}

/**
 * Get contract by ID
 */
export async function getContractById(
  contractId: string
): Promise<ContractWithSignatures | null> {
  return db.contract.findUnique({
    where: { id: contractId },
    include: {
      signatures: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              avatar: true,
              phone: true,
            },
          },
        },
      },
    },
  });
}

/**
 * Get contracts for a home
 */
export async function getHomeContracts(
  homeId: string,
  userId: string
): Promise<Contract[]> {
  await validateHomePermission(homeId, userId, ['OWNER', 'ADMIN', 'MEMBER']);

  return db.contract.findMany({
    where: { homeId },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Update contract
 */
export async function updateContract(
  contractId: string,
  userId: string,
  input: Partial<CreateContractInput>
): Promise<Contract> {
  const contract = await db.contract.findUnique({
    where: { id: contractId },
  });

  if (!contract) {
    throw new Error('Contract not found');
  }

  await validateHomePermission(contract.homeId, userId, ['OWNER', 'ADMIN']);

  const updated = await db.contract.update({
    where: { id: contractId },
    data: input,
  });

  await logActivity(contract.homeId, userId, 'updated', 'contract', contractId);

  return updated;
}

/**
 * Sign a contract
 */
export async function signContract(
  userId: string,
  input: SignContractInput & { ipAddress?: string; userAgent?: string }
): Promise<ContractSignature> {
  const contract = await db.contract.findUnique({
    where: { id: input.contractId },
    include: {
      signatures: true,
      home: {
        include: {
          members: { where: { isActive: true } },
        },
      },
    },
  });

  if (!contract) {
    throw new Error('Contract not found');
  }

  // Check if user is a member of the home
  const isMember = contract.home.members.some(m => m.userId === userId);
  if (!isMember) {
    throw new Error('Only home members can sign this contract');
  }

  // Check if already signed
  const existingSignature = contract.signatures.find(s => s.userId === userId);
  if (existingSignature) {
    throw new Error('You have already signed this contract');
  }

  const signature = await db.contractSignature.create({
    data: {
      contractId: input.contractId,
      userId,
      signatureData: input.signatureData,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });

  // Check if all members have signed
  const updatedContract = await db.contract.findUnique({
    where: { id: input.contractId },
    include: { signatures: true },
  });

  if (updatedContract && updatedContract.signatures.length === contract.home.members.length) {
    await db.contract.update({
      where: { id: input.contractId },
      data: {
        status: 'ACTIVE',
        signedAt: new Date(),
      },
    });
  }

  await logActivity(contract.homeId, userId, 'signed', 'contract', input.contractId);

  return signature;
}

/**
 * Delete contract (soft delete)
 */
export async function deleteContract(
  contractId: string,
  userId: string
): Promise<Contract> {
  const contract = await db.contract.findUnique({
    where: { id: contractId },
  });

  if (!contract) {
    throw new Error('Contract not found');
  }

  await validateHomePermission(contract.homeId, userId, ['OWNER', 'ADMIN']);

  const deleted = await db.contract.update({
    where: { id: contractId },
    data: { status: 'TERMINATED' },
  });

  await logActivity(contract.homeId, userId, 'deleted', 'contract', contractId);

  return deleted;
}

// ============================================
// CONTRACT EXPIRY CHECKS
// ============================================

/**
 * Get contracts expiring soon
 */
export async function getExpiringContracts(days: number = 30): Promise<Contract[]> {
  const now = new Date();
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);

  return db.contract.findMany({
    where: {
      status: 'ACTIVE',
      endDate: {
        gte: now,
        lte: futureDate,
      },
    },
    include: {
      home: {
        include: {
          members: {
            where: { isActive: true, role: { in: ['OWNER', 'ADMIN'] } },
            include: { user: true },
          },
        },
      },
    },
  });
}

/**
 * Check and mark contracts for renewal
 */
export async function checkContractRenewals(): Promise<void> {
  const now = new Date();

  // Find contracts that should be marked for renewal
  const contracts = await db.contract.findMany({
    where: {
      status: 'ACTIVE',
      autoRenew: true,
      endDate: {
        lte: now,
      },
    },
  });

  for (const contract of contracts) {
    // Mark as renewal due
    await db.contract.update({
      where: { id: contract.id },
      data: { status: 'RENEWAL_DUE' },
    });

    // Create new contract with updated dates
    if (contract.endDate) {
      const newStartDate = new Date(contract.endDate);
      newStartDate.setDate(newStartDate.getDate() + 1);
      
      const newEndDate = new Date(newStartDate);
      newEndDate.setFullYear(newEndDate.getFullYear() + 1);

      await db.contract.create({
        data: {
          homeId: contract.homeId,
          title: contract.title,
          type: contract.type,
          monthlyRent: contract.monthlyRent,
          securityDeposit: contract.securityDeposit,
          noticePeriodDays: contract.noticePeriodDays,
          autoRenew: true,
          renewalReminderDays: contract.renewalReminderDays,
          startDate: newStartDate,
          endDate: newEndDate,
          status: 'PENDING_SIGNATURE',
        },
      });
    }
  }
}

// ============================================
// HOUSE RULES MANAGEMENT
// ============================================

/**
 * Create house rules
 */
export async function createHouseRule(
  userId: string,
  homeId: string,
  title: string,
  content: string
): Promise<HouseRule> {
  await validateHomePermission(homeId, userId, ['OWNER', 'ADMIN']);

  // Deactivate previous rules
  await db.houseRule.updateMany({
    where: { homeId, isActive: true },
    data: { isActive: false },
  });

  const houseRule = await db.houseRule.create({
    data: {
      homeId,
      title,
      content,
      version: 1,
      isActive: true,
    },
  });

  await logActivity(homeId, userId, 'created', 'house_rule', houseRule.id);

  return houseRule;
}

/**
 * Get active house rules for a home
 */
export async function getActiveHouseRule(homeId: string): Promise<HouseRuleWithSignatures | null> {
  return db.houseRule.findFirst({
    where: { homeId, isActive: true },
    include: {
      signatures: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              avatar: true,
              phone: true,
            },
          },
        },
      },
    },
  });
}

/**
 * Update house rules (creates new version)
 */
export async function updateHouseRule(
  houseRuleId: string,
  userId: string,
  title: string,
  content: string
): Promise<HouseRule> {
  const existing = await db.houseRule.findUnique({
    where: { id: houseRuleId },
  });

  if (!existing) {
    throw new Error('House rules not found');
  }

  await validateHomePermission(existing.homeId, userId, ['OWNER', 'ADMIN']);

  // Create new version
  const newRule = await db.houseRule.create({
    data: {
      homeId: existing.homeId,
      title,
      content,
      version: existing.version + 1,
      isActive: true,
    },
  });

  // Deactivate old version
  await db.houseRule.update({
    where: { id: houseRuleId },
    data: { isActive: false },
  });

  await logActivity(existing.homeId, userId, 'updated', 'house_rule', newRule.id, existing, newRule);

  return newRule;
}

/**
 * Sign house rules
 */
export async function signHouseRule(
  userId: string,
  houseRuleId: string,
  ipAddress?: string
): Promise<HouseRuleSignature> {
  const houseRule = await db.houseRule.findUnique({
    where: { id: houseRuleId },
    include: {
      signatures: true,
      home: {
        include: { members: { where: { isActive: true } } },
      },
    },
  });

  if (!houseRule) {
    throw new Error('House rules not found');
  }

  if (!houseRule.isActive) {
    throw new Error('Cannot sign inactive house rules');
  }

  // Check if user is a member
  const isMember = houseRule.home.members.some(m => m.userId === userId);
  if (!isMember) {
    throw new Error('Only home members can sign house rules');
  }

  // Check if already signed
  const existingSignature = houseRule.signatures.find(s => s.userId === userId);
  if (existingSignature) {
    throw new Error('You have already agreed to these house rules');
  }

  const signature = await db.houseRuleSignature.create({
    data: {
      houseRuleId,
      userId,
      ipAddress,
    },
  });

  await logActivity(houseRule.homeId, userId, 'signed', 'house_rule', houseRuleId);

  return signature;
}
