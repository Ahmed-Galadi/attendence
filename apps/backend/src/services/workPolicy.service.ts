import { prisma } from '../lib/prisma';
import { DEFAULT_POLICY } from '../lib/workhours';
import { AppError } from '../middlewares/errorHandler';
import { Role } from '@prisma/client';

type PolicyData = Partial<{
  workdayStartMin: number;
  lateAfterMin: number;
  workdayEndMin: number;
  standardMinutes: number;
  workdays: number[];
  annualLeaveDays: number;
  sickDays: number;
}>;

export class WorkPolicyService {
  async getPolicy(callerRole: Role, callerBrandId: string | null, requestedBrandId?: string | null) {
    const brandId = this.resolveBrandId(callerRole, callerBrandId, requestedBrandId);
    if (brandId) await this.ensureGroupExists(brandId);

    const policy = brandId
      ? await prisma.workPolicy.findUnique({ where: { brandId } })
      : await prisma.workPolicy.findFirst({ where: { brandId: null } });

    return {
      id: policy?.id ?? null,
      brandId,
      workdayStartMin: policy?.workdayStartMin ?? DEFAULT_POLICY.workdayStartMin,
      lateAfterMin: policy?.lateAfterMin ?? DEFAULT_POLICY.lateAfterMin,
      workdayEndMin: policy?.workdayEndMin ?? DEFAULT_POLICY.workdayEndMin,
      standardMinutes: policy?.standardMinutes ?? DEFAULT_POLICY.standardMinutes,
      workdays: policy?.workdays ?? [...DEFAULT_POLICY.workdays],
      annualLeaveDays: policy?.annualLeaveDays ?? DEFAULT_POLICY.annualLeaveDays,
      sickDays: policy?.sickDays ?? DEFAULT_POLICY.sickDays,
    };
  }

  async updatePolicy(callerRole: Role, requestedBrandId: string | null | undefined, data: PolicyData) {
    if (callerRole !== Role.TIER1_GLOBAL_ADMIN) {
      throw new AppError(403, 'Only global admins can edit work policies');
    }

    const brandId = requestedBrandId ?? null;
    if (brandId) await this.ensureGroupExists(brandId);

    const current = await this.getPolicy(Role.TIER1_GLOBAL_ADMIN, null, brandId);
    const next = { ...current, ...data };

    if (next.lateAfterMin < next.workdayStartMin) {
      throw new AppError(400, 'Late threshold cannot be before the workday start');
    }
    if (next.workdayEndMin <= next.workdayStartMin) {
      throw new AppError(400, 'Absent threshold must be after the workday start');
    }
    if (next.lateAfterMin > next.workdayEndMin) {
      throw new AppError(400, 'Late threshold cannot be after the absent threshold');
    }

    const payload = {
      workdayStartMin: next.workdayStartMin,
      lateAfterMin: next.lateAfterMin,
      workdayEndMin: next.workdayEndMin,
      standardMinutes: next.standardMinutes,
      workdays: next.workdays,
      annualLeaveDays: next.annualLeaveDays,
      sickDays: next.sickDays,
    };

    if (brandId) {
      return prisma.workPolicy.upsert({
        where: { brandId },
        update: payload,
        create: { ...payload, brandId },
      });
    }

    const existing = await prisma.workPolicy.findFirst({ where: { brandId: null } });
    if (existing) {
      return prisma.workPolicy.update({ where: { id: existing.id }, data: payload });
    }
    return prisma.workPolicy.create({ data: payload });
  }

  private resolveBrandId(callerRole: Role, callerBrandId: string | null, requestedBrandId?: string | null) {
    if (callerRole === Role.TIER1_GLOBAL_ADMIN) return requestedBrandId ?? null;
    if (!callerBrandId) throw new AppError(403, 'User has no group assigned');
    if (requestedBrandId && requestedBrandId !== callerBrandId) {
      throw new AppError(403, 'Cannot view policies for another group');
    }
    return callerBrandId;
  }

  private async ensureGroupExists(brandId: string) {
    const brand = await prisma.brand.findUnique({ where: { id: brandId }, select: { id: true } });
    if (!brand) throw new AppError(404, 'Group not found');
  }
}

export const workPolicyService = new WorkPolicyService();
