import { prisma } from './prisma';
import { WorkingDay, AllocationUnit } from '@prisma/client';
import { addDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend, format } from 'date-fns';

export interface CapacityInput {
  resourceId: string;
  startDate: Date;
  endDate: Date;
}

export interface CapacityResult {
  resourceId: string;
  periodStart: Date;
  periodEnd: Date;
  totalWorkingDays: number;
  dailyHours: number;
  totalWorkingHours: number;
  holidayHours: number;
  leaveHours: number;
  bufferHours: number;
  allocatedHours: number;
  availableHours: number;
  utilization: number;
  breakdown: DailyCapacity[];
}

export interface DailyCapacity {
  date: Date;
  isWorkingDay: boolean;
  dailyHours: number;
  holidayHours: number;
  leaveHours: number;
  bufferHours: number;
  allocatedHours: number;
  availableHours: number;
}

export interface WeeklyCapacityResult {
  weekStart: Date;
  weekEnd: Date;
  workingDays: number;
  dailyHours: number;
  totalHours: number;
  holidayHours: number;
  leaveHours: number;
  bufferHours: number;
  allocatedHours: number;
  availableHours: number;
  utilization: number;
}

const WORKING_DAY_MAP: Record<WorkingDay, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 0,
};

function getWorkingDayNumbers(workingDays: WorkingDay[]): number[] {
  return workingDays.map((d) => WORKING_DAY_MAP[d]);
}

function isWorkingDay(date: Date, workingDayNumbers: number[]): boolean {
  return workingDayNumbers.includes(date.getDay());
}

export async function calculateCapacity(input: CapacityInput): Promise<CapacityResult> {
  const { resourceId, startDate, endDate } = input;

  // Fetch resource with all related data
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    include: {
      holidays: {
        where: {
          date: { gte: startDate, lte: endDate },
        },
      },
      leaves: {
        where: {
          status: LeaveStatus.APPROVED,
          OR: [
            { startDate: { lte: endDate }, endDate: { gte: startDate } },
          ],
        },
      },
      buffers: true,
      allocations: {
        where: {
          OR: [
            { startDate: { lte: endDate }, endDate: { gte: startDate } },
          ],
        },
        include: { issue: true },
      },
    },
  });

  if (!resource) {
    throw new Error(`Resource ${resourceId} not found`);
  }

  const workingDayNumbers = getWorkingDayNumbers(resource.workingDays);
  const dailyHours = resource.dailyHours;

  // Calculate buffer hours per day
  const weeklyBufferHours = resource.buffers.reduce((sum, b) => sum + b.hoursPerWeek, 0);
  const bufferHoursPerDay = weeklyBufferHours / 5; // Assume 5-day work week for buffer distribution

  // Generate daily breakdown
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const dailyBreakdown: DailyCapacity[] = [];
  let totalWorkingDays = 0;
  let totalHolidayHours = 0;
  let totalLeaveHours = 0;
  let totalBufferHours = 0;
  let totalAllocatedHours = 0;

  for (const day of days) {
    const isWorkDay = isWorkingDay(day, workingDayNumbers);
    
    if (!isWorkDay) {
      dailyBreakdown.push({
        date: day,
        isWorkingDay: false,
        dailyHours: 0,
        holidayHours: 0,
        leaveHours: 0,
        bufferHours: 0,
        allocatedHours: 0,
        availableHours: 0,
      });
      continue;
    }

    totalWorkingDays++;

    // Check holidays
    const holiday = resource.holidays.find((h) => 
      h.date.toDateString() === day.toDateString()
    );
    const holidayHours = holiday ? dailyHours : 0;
    totalHolidayHours += holidayHours;

    // Check leaves
    let leaveHours = 0;
    for (const leave of resource.leaves) {
      if (leave.startDate <= day && leave.endDate >= day) {
        if (leave.isHalfDay) {
          leaveHours += dailyHours / 2;
        } else {
          leaveHours += dailyHours;
        }
      }
    }
    totalLeaveHours += leaveHours;

    // Buffer hours (distribute weekly buffer across working days)
    const bufferHours = bufferHoursPerDay;
    totalBufferHours += bufferHours;

    // Allocations for this day
    let allocatedHours = 0;
    for (const allocation of resource.allocations) {
      if (allocation.startDate <= day && allocation.endDate >= day) {
        // Distribute allocation hours across the allocation period
        const allocationDays = eachDayOfInterval({
          start: allocation.startDate,
          end: allocation.endDate,
        }).filter((d) => isWorkingDay(d, workingDayNumbers)).length;
        
        if (allocationDays > 0) {
          const hoursPerDay = allocation.allocatedHours / allocationDays;
          allocatedHours += hoursPerDay;
        }
      }
    }
    totalAllocatedHours += allocatedHours;

    const availableHours = Math.max(0, dailyHours - holidayHours - leaveHours - bufferHours - allocatedHours);

    dailyBreakdown.push({
      date: day,
      isWorkingDay: true,
      dailyHours,
      holidayHours,
      leaveHours,
      bufferHours,
      allocatedHours,
      availableHours,
    });
  }

  const totalWorkingHours = totalWorkingDays * dailyHours;
  const availableHours = Math.max(0, totalWorkingHours - totalHolidayHours - totalLeaveHours - totalBufferHours - totalAllocatedHours);
  const utilization = totalWorkingHours > 0 ? (totalAllocatedHours / totalWorkingHours) * 100 : 0;

  return {
    resourceId,
    periodStart: startDate,
    periodEnd: endDate,
    totalWorkingDays,
    dailyHours,
    totalWorkingHours,
    holidayHours: totalHolidayHours,
    leaveHours: totalLeaveHours,
    bufferHours: totalBufferHours,
    allocatedHours: totalAllocatedHours,
    availableHours,
    utilization: Math.round(utilization * 100) / 100,
    breakdown: dailyBreakdown,
  };
}

export async function calculateWeeklyCapacities(
  resourceId: string,
  weeks: number = 12
): Promise<WeeklyCapacityResult[]> {
  const today = new Date();
  const startDate = startOfWeek(today, { weekStartsOn: 1 }); // Monday
  const results: WeeklyCapacityResult[] = [];

  for (let i = 0; i < weeks; i++) {
    const weekStart = addDays(startDate, i * 7);
    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });
    
    const capacity = await calculateCapacity({
      resourceId,
      startDate: weekStart,
      endDate: weekEnd,
    });

    results.push({
      weekStart,
      weekEnd,
      workingDays: capacity.totalWorkingDays,
      dailyHours: capacity.dailyHours,
      totalHours: capacity.totalWorkingHours,
      holidayHours: capacity.holidayHours,
      leaveHours: capacity.leaveHours,
      bufferHours: capacity.bufferHours,
      allocatedHours: capacity.allocatedHours,
      availableHours: capacity.availableHours,
      utilization: capacity.utilization,
    });
  }

  return results;
}

export async function getTeamCapacity(
  teamId: string,
  startDate: Date,
  endDate: Date
): Promise<CapacityResult[]> {
  const resources = await prisma.resource.findMany({
    where: { teamId, isActive: true },
    select: { id: true },
  });

  const results = await Promise.all(
    resources.map((r) => calculateCapacity({ resourceId: r.id, startDate, endDate }))
  );

  return results;
}

export async function getOverallocatedResources(
  startDate: Date,
  endDate: Date
): Promise<{ resourceId: string; utilization: number; overallocatedHours: number }[]> {
  const resources = await prisma.resource.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  const results = await Promise.all(
    resources.map(async (r) => {
      const capacity = await calculateCapacity({
        resourceId: r.id,
        startDate,
        endDate,
      });
      return {
        resourceId: r.id,
        utilization: capacity.utilization,
        overallocatedHours: capacity.availableHours < 0 ? Math.abs(capacity.availableHours) : 0,
      };
    })
  );

  return results.filter((r) => r.overallocatedHours > 0);
}

// Helper to get leave hours for a specific date range
export async function getLeaveHours(
  resourceId: string,
  startDate: Date,
  endDate: Date
): Promise<number> {
  const leaves = await prisma.leave.findMany({
    where: {
      resourceId,
      status: LeaveStatus.APPROVED,
      OR: [
        { startDate: { lte: endDate }, endDate: { gte: startDate } },
      ],
    },
  });

  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: { dailyHours: true, workingDays: true },
  });

  if (!resource) return 0;

  const workingDayNumbers = getWorkingDayNumbers(resource.workingDays);
  let totalHours = 0;

  for (const leave of leaves) {
    const leaveDays = eachDayOfInterval({
      start: leave.startDate > startDate ? leave.startDate : startDate,
      end: leave.endDate < endDate ? leave.endDate : endDate,
    }).filter((d) => isWorkingDay(d, workingDayNumbers));

    for (const day of leaveDays) {
      if (leave.isHalfDay) {
        totalHours += resource.dailyHours / 2;
      } else {
        totalHours += resource.dailyHours;
      }
    }
  }

  return totalHours;
}

import { LeaveStatus } from '@prisma/client';