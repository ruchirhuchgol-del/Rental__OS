// ============================================
// Rental Living OS - Contracts API Routes
// ============================================

import { NextRequest, NextResponse } from 'next/server';
import { createContractSchema, signContractSchema } from '@/lib/validations';
import {
  createContract,
  getContractById,
  getHomeContracts,
  updateContract,
  signContract,
  deleteContract,
  getActiveHouseRule,
  createHouseRule,
  updateHouseRule,
  signHouseRule,
} from '@/lib/services/contract.service';
import { z } from 'zod';

// GET /api/contracts - Get contracts
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const contractId = searchParams.get('contractId');
    const homeId = searchParams.get('homeId');
    const userId = searchParams.get('userId');
    const action = searchParams.get('action');

    // Get single contract
    if (contractId) {
      const contract = await getContractById(contractId);

      if (!contract) {
        return NextResponse.json(
          { success: false, error: { code: 'CONTRACT_NOT_FOUND', message: 'Contract not found' } },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, data: contract });
    }

    // Get active house rules
    if (action === 'house_rules' && homeId) {
      const houseRules = await getActiveHouseRule(homeId);
      return NextResponse.json({ success: true, data: houseRules });
    }

    // Get all contracts for home
    if (!homeId || !userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_PARAMS', message: 'Home ID and User ID are required' } },
        { status: 400 }
      );
    }

    const contracts = await getHomeContracts(homeId, userId);
    return NextResponse.json({ success: true, data: contracts });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error fetching contracts:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// POST /api/contracts - Create contract or house rules
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, userId, ...data } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    switch (action) {
      case 'create_contract':
        const validatedContract = createContractSchema.parse(data);
        const contract = await createContract(userId, validatedContract);
        return NextResponse.json({ success: true, data: contract }, { status: 201 });

      case 'sign_contract':
        const validatedSign = signContractSchema.parse(data);
        const signature = await signContract(userId, {
          ...validatedSign,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        });
        return NextResponse.json({ success: true, data: signature });

      case 'create_house_rules':
        if (!data.homeId || !data.title || !data.content) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_PARAMS', message: 'Home ID, title, and content are required' } },
            { status: 400 }
          );
        }
        const houseRule = await createHouseRule(userId, data.homeId, data.title, data.content);
        return NextResponse.json({ success: true, data: houseRule }, { status: 201 });

      case 'sign_house_rules':
        if (!data.houseRuleId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_HOUSE_RULE_ID', message: 'House Rule ID is required' } },
            { status: 400 }
          );
        }
        const hrSignature = await signHouseRule(userId, data.houseRuleId, data.ipAddress);
        return NextResponse.json({ success: true, data: hrSignature });

      default:
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_ACTION', message: 'Invalid action specified' } },
          { status: 400 }
        );
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.errors } },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error processing contract:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// PATCH /api/contracts - Update contract or house rules
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, userId, ...data } = body;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_USER_ID', message: 'User ID is required' } },
        { status: 400 }
      );
    }

    switch (action) {
      case 'update_contract':
        if (!data.contractId) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_CONTRACT_ID', message: 'Contract ID is required' } },
            { status: 400 }
          );
        }
        const validatedUpdate = createContractSchema.partial().parse(data);
        const updatedContract = await updateContract(data.contractId, userId, validatedUpdate);
        return NextResponse.json({ success: true, data: updatedContract });

      case 'update_house_rules':
        if (!data.houseRuleId || !data.title || !data.content) {
          return NextResponse.json(
            { success: false, error: { code: 'MISSING_PARAMS', message: 'House Rule ID, title, and content are required' } },
            { status: 400 }
          );
        }
        const updatedRule = await updateHouseRule(data.houseRuleId, userId, data.title, data.content);
        return NextResponse.json({ success: true, data: updatedRule });

      default:
        return NextResponse.json(
          { success: false, error: { code: 'INVALID_ACTION', message: 'Invalid action specified' } },
          { status: 400 }
        );
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid input', details: error.errors } },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error updating contract:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}

// DELETE /api/contracts - Delete contract
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const contractId = searchParams.get('contractId');
    const userId = searchParams.get('userId');

    if (!contractId || !userId) {
      return NextResponse.json(
        { success: false, error: { code: 'MISSING_PARAMS', message: 'Contract ID and User ID are required' } },
        { status: 400 }
      );
    }

    const contract = await deleteContract(contractId, userId);
    return NextResponse.json({ success: true, data: contract });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { success: false, error: { code: 'OPERATION_FAILED', message: error.message } },
        { status: 400 }
      );
    }
    console.error('Error deleting contract:', error);
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    );
  }
}
