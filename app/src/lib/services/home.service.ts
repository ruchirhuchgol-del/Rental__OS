// ============================================
// Rental Living OS - Home Service
// Enterprise-grade home management business logic
// ============================================

import { db } from '@/lib/db';
import type { 
  Home, HomeMember, User, HomeSummary,
  CreateHomeInput, JoinHomeInput, MemberRole 
} from '@/types';
import { nanoid } from 'nanoid';

// ============================================
// TYPES
// ============================================

export interface HomeWithMembers extends Home {
  members: (HomeMember & { user: User })[];
}

// ============================================
// HOME CRUD OPERATIONS
// ============================================

/**
 * Create a new home with the creator as OWNER
 */
export async function createHome(
  userId: string, 
  input: CreateHomeInput
): Promise<HomeWithMembers> {
  const home = await db.home.create({
    data: {
      name: input.name,
      description: input.description,
      address: input.address,
      city: input.city,
      monthlyRent: input.monthlyRent,
      securityDeposit: input.securityDeposit,
      rentDueDate: input.rentDueDate,
      landlordName: input.landlordName,
      landlordPhone: input.landlordPhone,
      landlordEmail: input.landlordEmail,
      members: {
        create: {
          userId,
          role: 'OWNER',
        },
      },
    },
    include: {
      members: {
        where: { isActive: true },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              phone: true,
              avatar: true,
              upiId: true,
            },
          },
        },
      },
    },
  });

  // Log activity
  await logActivity(home.id, userId, 'created', 'home', home.id);

  return home as HomeWithMembers;
}

/**
 * Get a home by ID with members
 */
export async function getHomeById(homeId: string): Promise<HomeWithMembers | null> {
  return db.home.findUnique({
    where: { id: homeId },
    include: {
      members: {
        where: { isActive: true },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              phone: true,
              avatar: true,
              upiId: true,
            },
          },
        },
      },
    },
  }) as Promise<HomeWithMembers | null>;
}

/**
 * Get all homes for a user
 */
export async function getUserHomes(userId: string): Promise<HomeSummary[]> {
  const homeMembers = await db.homeMember.findMany({
    where: {
      userId,
      isActive: true,
    },
    include: {
      home: {
        include: {
          members: {
            where: { isActive: true },
          },
          expenses: {
            where: { deletedAt: null },
          },
        },
      },
    },
  });

  return homeMembers.map((hm) => {
    const totalExpenses = hm.home.expenses.reduce((sum, e) => sum + e.amount, 0);
    
    return {
      id: hm.home.id,
      name: hm.home.name,
      memberCount: hm.home.members.length,
      totalExpenses,
      userBalance: hm.balance,
      role: hm.role as MemberRole,
    };
  });
}

/**
 * Update a home
 */
export async function updateHome(
  homeId: string,
  userId: string,
  input: Partial<CreateHomeInput>
): Promise<Home> {
  // Check if user is admin or owner
  await validateHomePermission(homeId, userId, ['OWNER', 'ADMIN']);

  const oldHome = await db.home.findUnique({ where: { id: homeId } });
  
  const home = await db.home.update({
    where: { id: homeId },
    data: input,
  });

  await logActivity(homeId, userId, 'updated', 'home', homeId, oldHome, home);

  return home;
}

/**
 * Delete/archive a home (soft delete)
 */
export async function archiveHome(homeId: string, userId: string): Promise<Home> {
  // Only owner can archive
  await validateHomePermission(homeId, userId, ['OWNER']);

  const home = await db.home.update({
    where: { id: homeId },
    data: { status: 'ARCHIVED' },
  });

  await logActivity(homeId, userId, 'archived', 'home', homeId);

  return home;
}

// ============================================
// MEMBER MANAGEMENT
// ============================================

/**
 * Join a home using invite code
 */
export async function joinHome(
  userId: string,
  input: JoinHomeInput
): Promise<HomeMember & { home: Home }> {
  const home = await db.home.findUnique({
    where: { inviteCode: input.inviteCode },
  });

  if (!home) {
    throw new Error('Invalid invite code');
  }

  if (home.status !== 'ACTIVE') {
    throw new Error('This home is not accepting new members');
  }

  // Check if user is already a member
  const existingMember = await db.homeMember.findUnique({
    where: {
      homeId_userId: {
        homeId: home.id,
        userId,
      },
    },
  });

  if (existingMember) {
    if (existingMember.isActive) {
      throw new Error('You are already a member of this home');
    }
    // Reactivate membership
    const member = await db.homeMember.update({
      where: { id: existingMember.id },
      data: { 
        isActive: true, 
        role: 'MEMBER',
        leftAt: null,
      },
      include: { home: true },
    });
    
    await logActivity(home.id, userId, 'rejoined', 'member', userId);
    return member;
  }

  // Create new membership
  const member = await db.homeMember.create({
    data: {
      homeId: home.id,
      userId,
      nickname: input.nickname,
      role: 'MEMBER',
    },
    include: { home: true },
  });

  await logActivity(home.id, userId, 'joined', 'member', userId);

  return member;
}

/**
 * Leave a home
 */
export async function leaveHome(homeId: string, userId: string): Promise<HomeMember> {
  const member = await db.homeMember.findUnique({
    where: {
      homeId_userId: { homeId, userId },
    },
  });

  if (!member) {
    throw new Error('You are not a member of this home');
  }

  if (member.role === 'OWNER') {
    // Check if there are other members
    const otherMembers = await db.homeMember.count({
      where: { homeId, isActive: true, userId: { not: userId } },
    });

    if (otherMembers > 0) {
      throw new Error('Owner must transfer ownership before leaving. Assign a new owner first.');
    }
    
    // Archive home if owner is the only member
    await db.home.update({
      where: { id: homeId },
      data: { status: 'ARCHIVED' },
    });
  }

  const updatedMember = await db.homeMember.update({
    where: { id: member.id },
    data: { 
      isActive: false, 
      leftAt: new Date(),
    },
  });

  await logActivity(homeId, userId, 'left', 'member', userId);

  return updatedMember;
}

/**
 * Update member role
 */
export async function updateMemberRole(
  homeId: string,
  requestingUserId: string,
  targetUserId: string,
  newRole: MemberRole
): Promise<HomeMember> {
  await validateHomePermission(homeId, requestingUserId, ['OWNER']);

  // Can't change own role
  if (requestingUserId === targetUserId) {
    throw new Error('Cannot change your own role');
  }

  // If making someone OWNER, demote current owner to ADMIN
  if (newRole === 'OWNER') {
    const currentOwner = await db.homeMember.findFirst({
      where: { homeId, role: 'OWNER', isActive: true },
    });

    if (currentOwner) {
      await db.homeMember.update({
        where: { id: currentOwner.id },
        data: { role: 'ADMIN' },
      });
    }
  }

  const member = await db.homeMember.update({
    where: {
      homeId_userId: { homeId, userId: targetUserId },
    },
    data: { role: newRole },
  });

  await logActivity(homeId, requestingUserId, 'updated_role', 'member', targetUserId, undefined, { newRole });

  return member;
}

/**
 * Remove a member from home (admin action)
 */
export async function removeMember(
  homeId: string,
  requestingUserId: string,
  targetUserId: string
): Promise<HomeMember> {
  await validateHomePermission(homeId, requestingUserId, ['OWNER', 'ADMIN']);

  const targetMember = await db.homeMember.findUnique({
    where: {
      homeId_userId: { homeId, userId: targetUserId },
    },
  });

  if (!targetMember || !targetMember.isActive) {
    throw new Error('Member not found');
  }

  if (targetMember.role === 'OWNER') {
    throw new Error('Cannot remove the owner');
  }

  const member = await db.homeMember.update({
    where: { id: targetMember.id },
    data: { 
      isActive: false, 
      leftAt: new Date(),
    },
  });

  await logActivity(homeId, requestingUserId, 'removed', 'member', targetUserId);

  return member;
}

/**
 * Regenerate invite code
 */
export async function regenerateInviteCode(
  homeId: string,
  userId: string
): Promise<string> {
  await validateHomePermission(homeId, userId, ['OWNER', 'ADMIN']);

  const newCode = nanoid(10);
  
  await db.home.update({
    where: { id: homeId },
    data: { inviteCode: newCode },
  });

  await logActivity(homeId, userId, 'regenerated_invite', 'home', homeId);

  return newCode;
}

// ============================================
// HELPERS
// ============================================

/**
 * Validate that user has required role in home
 */
export async function validateHomePermission(
  homeId: string,
  userId: string,
  allowedRoles: MemberRole[]
): Promise<HomeMember> {
  const member = await db.homeMember.findUnique({
    where: {
      homeId_userId: { homeId, userId },
    },
  });

  if (!member || !member.isActive) {
    throw new Error('You are not a member of this home');
  }

  if (!allowedRoles.includes(member.role as MemberRole)) {
    throw new Error('You do not have permission to perform this action');
  }

  return member;
}

/**
 * Check if user is a member of a home
 */
export async function isHomeMember(homeId: string, userId: string): Promise<boolean> {
  const member = await db.homeMember.findUnique({
    where: {
      homeId_userId: { homeId, userId },
    },
  });

  return !!member?.isActive;
}

/**
 * Log activity for audit trail
 */
async function logActivity(
  homeId: string,
  userId: string,
  action: string,
  entityType: string,
  entityId?: string,
  oldValue?: unknown,
  newValue?: unknown
): Promise<void> {
  await db.activity.create({
    data: {
      homeId,
      userId,
      action,
      entityType,
      entityId,
      oldValue: oldValue ? JSON.stringify(oldValue) : null,
      newValue: newValue ? JSON.stringify(newValue) : null,
    },
  });
}

// Export the logActivity function for use in other services
export { logActivity };
