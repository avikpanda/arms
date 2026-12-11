'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { UserRole, ResourceRole, WorkingDay, LeaveType, LeaveStatus, AllocationUnit, BreakdownStatus, ChecklistItemStatus } from '@prisma/client';
import { z } from 'zod';

// Resource actions
const createResourceSchema = z.object({
  userId: z.string().cuid(),
  employeeId: z.string().min(1).max(50),
  role: z.nativeEnum(ResourceRole),
  teamId: z.string().cuid().nullable().optional(),
  dailyHours: z.number().min(1).max(24).default(8),
  workingDays: z.array(z.nativeEnum(WorkingDay)).min(1),
});

export async function createResource(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const data = createResourceSchema.parse({
    userId: formData.get('userId'),
    employeeId: formData.get('employeeId'),
    role: formData.get('role'),
    teamId: formData.get('teamId') || null,
    dailyHours: Number(formData.get('dailyHours')) || 8,
    workingDays: JSON.parse(formData.get('workingDays') as string),
  });

  const resource = await prisma.resource.create({
    data: {
      userId: data.userId,
      employeeId: data.employeeId,
      role: data.role,
      teamId: data.teamId,
      dailyHours: data.dailyHours,
      workingDays: data.workingDays,
    },
  });

  await prisma.activity.create({
    data: {
      userId: (session.user as any).id,
      action: 'CREATED',
      entityType: 'RESOURCE',
      entityId: resource.id,
      newData: resource,
    },
  });

  revalidatePath('/resources');
  return resource;
}

export async function updateResource(resourceId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const resource = await prisma.resource.update({
    where: { id: resourceId },
    data: {
      role: formData.get('role') as ResourceRole,
      teamId: formData.get('teamId') as string || null,
      dailyHours: Number(formData.get('dailyHours')) || 8,
      workingDays: JSON.parse(formData.get('workingDays') as string) as WorkingDay[],
    },
  });

  revalidatePath('/resources');
  return resource;
}

export async function deleteResource(resourceId: string) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  await prisma.resource.update({
    where: { id: resourceId },
    data: { isActive: false },
  });

  revalidatePath('/resources');
}

// Allocation actions
const createAllocationSchema = z.object({
  resourceId: z.string().cuid(),
  issueId: z.string().cuid(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  allocatedHours: z.number().min(0.25),
  unit: z.nativeEnum(AllocationUnit).default(AllocationUnit.HOURS),
  isFixed: z.boolean().default(false),
});

export async function createAllocation(formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const data = createAllocationSchema.parse({
    resourceId: formData.get('resourceId'),
    issueId: formData.get('issueId'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    allocatedHours: Number(formData.get('allocatedHours')),
    unit: formData.get('unit') || AllocationUnit.HOURS,
    isFixed: formData.get('isFixed') === 'true',
  });

  const allocation = await prisma.allocation.create({
    data: {
      ...data,
      createdBy: (session.user as any).id,
    },
  });

  revalidatePath('/planner');
  return allocation;
}

export async function updateAllocation(allocationId: string, formData: FormData) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const allocation = await prisma.allocation.update({
    where: { id: allocationId },
    data: {
      startDate: formData.get('startDate') ? new Date(formData.get('startDate') as string) : undefined,
      endDate: formData.get('endDate') ? new Date(formData.get('endDate') as string) : undefined,
      allocatedHours: formData.get('allocatedHours') ? Number(formData.get('allocatedHours')) : undefined,
      unit: formData.get('unit') as AllocationUnit | undefined,
      isFixed: formData.get('isFixed') === 'true',
    },
  });

  revalidatePath('/planner');
  return allocation;
}

export async function deleteAllocation(allocationId: string) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  await prisma.allocation.delete({ where: { id: allocationId } });
  revalidatePath('/planner');
}

// Leave actions
const createLeaveSchema = z.object({
  resourceId: z.string().cuid(),
  type: z.nativeEnum(LeaveType),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isHalfDay: z.boolean().default(false),
  halfDayPeriod: z.enum(['MORNING', 'AFTERNOON']).nullable().optional(),
  reason: z.string().max(1000).optional(),
});

export async function createLeave(formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    throw new Error('Unauthorized');
  }

  const data = createLeaveSchema.parse({
    resourceId: formData.get('resourceId'),
    type: formData.get('type'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    isHalfDay: formData.get('isHalfDay') === 'true',
    halfDayPeriod: formData.get('halfDayPeriod') || null,
    reason: formData.get('reason') as string || undefined,
  });

  const leave = await prisma.leave.create({
    data: {
      ...data,
      status: LeaveStatus.PENDING,
    },
  });

  revalidatePath('/resources');
  return leave;
}

export async function approveLeave(leaveId: string) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const leave = await prisma.leave.update({
    where: { id: leaveId },
    data: {
      status: LeaveStatus.APPROVED,
      approvedBy: (session.user as any).id,
      approvedAt: new Date(),
    },
  });

  revalidatePath('/resources');
  return leave;
}

export async function rejectLeave(leaveId: string) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  const leave = await prisma.leave.update({
    where: { id: leaveId },
    data: {
      status: LeaveStatus.REJECTED,
      approvedBy: (session.user as any).id,
      approvedAt: new Date(),
    },
  });

  revalidatePath('/resources');
  return leave;
}

// Breakdown actions
const createBreakdownSchema = z.object({
  issueId: z.string().cuid(),
  items: z.array(z.object({
    title: z.string().min(3).max(200),
    description: z.string().max(2000).optional(),
    estimatedHours: z.number().min(0.25).max(200),
    order: z.number().int().min(0),
  })).min(1),
});

export async function createBreakdown(formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    throw new Error('Unauthorized');
  }

  const developerResource = await prisma.resource.findUnique({
    where: { userId: (session.user as any).id },
  });

  if (!developerResource) {
    throw new Error('No resource found for user');
  }

  const data = createBreakdownSchema.parse({
    issueId: formData.get('issueId'),
    items: JSON.parse(formData.get('items') as string),
  });

  const totalHours = data.items.reduce((sum, item) => sum + item.estimatedHours, 0);

  const breakdown = await prisma.breakdown.create({
    data: {
      issueId: data.issueId,
      developerId: developerResource.id,
      status: BreakdownStatus.DRAFT,
      totalEstimatedHours: totalHours,
      items: {
        create: data.items.map((item, index) => ({
          ...item,
          order: index,
          status: ChecklistItemStatus.NOT_STARTED,
        })),
      },
    },
  });

  await prisma.activity.create({
    data: {
      userId: (session.user as any).id,
      action: 'CREATED',
      entityType: 'BREAKDOWN',
      entityId: breakdown.id,
      newData: breakdown,
    },
  });

  revalidatePath('/breakdowns');
  return breakdown;
}

export async function submitBreakdown(breakdownId: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error('Unauthorized');
  }

  const breakdown = await prisma.breakdown.update({
    where: { id: breakdownId },
    data: {
      status: BreakdownStatus.SUBMITTED,
      submittedAt: new Date(),
    },
  });

  // Assign reviewer (in real app, this would be more sophisticated)
  const reviewer = await prisma.user.findFirst({
    where: { role: UserRole.SENIOR_DEVELOPER },
  });

  if (reviewer) {
    await prisma.breakdown.update({
      where: { id: breakdownId },
      data: { reviewerId: reviewer.id },
    });
  }

  revalidatePath('/breakdowns');
  return breakdown;
}

export async function reviewBreakdown(breakdownId: string, action: 'APPROVE' | 'REQUEST_CHANGES', comment: string, itemComments: Array<{ itemId: string; comment: string }>) {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.SENIOR_DEVELOPER) {
    throw new Error('Unauthorized');
  }

  const newStatus = action === 'APPROVE' ? BreakdownStatus.APPROVED : BreakdownStatus.CHANGES_REQUESTED;

  const review = await prisma.review.create({
    data: {
      breakdownId,
      reviewerId: (session.user as any).id,
      action,
      comment,
      comments: {
        create: itemComments.map((c) => ({
          itemId: c.itemId,
          authorId: (session.user as any).id,
          content: c.comment,
        })),
      },
    },
  });

  await prisma.breakdown.update({
    where: { id: breakdownId },
    data: {
      status: newStatus,
      reviewedAt: new Date(),
      ...(action === 'APPROVE' && { approvedAt: new Date() }),
    },
  });

  revalidatePath('/breakdowns');
  return review;
}

// Checklist update actions
export async function updateChecklistItem(itemId: string, status: ChecklistItemStatus, hoursSpent?: number, comment?: string) {
  const session = await auth();
  if (!session?.user) {
    throw new Error('Unauthorized');
  }

  const update = await prisma.checklistUpdate.create({
    data: {
      itemId,
      authorId: (session.user as any).id,
      status,
      hoursSpent,
      comment,
    },
  });

  const existingItem = await prisma.breakdownItem.findUnique({
    where: { id: itemId },
    select: { startedAt: true },
  });

  await prisma.breakdownItem.update({
    where: { id: itemId },
    data: {
      status,
      ...(status === ChecklistItemStatus.IN_PROGRESS && !existingItem?.startedAt && { startedAt: new Date() }),
      ...(status === ChecklistItemStatus.COMPLETED && { completedAt: new Date() }),
    },
  });

  revalidatePath('/breakdowns');
  return update;
}

// Sync actions
export async function syncJiraProjects() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  // Implementation would call Jira API
  // This is a placeholder
  return { success: true, message: 'Jira sync initiated' };
}

export async function syncZohoLeaves() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== UserRole.MANAGER) {
    throw new Error('Unauthorized');
  }

  // Implementation would call Zoho People API
  // This is a placeholder
  return { success: true, message: 'Zoho sync initiated' };
}