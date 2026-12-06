import { describe, it, expect, vi, beforeEach } from 'vitest';
import { calculateCapacity, getWorkingDaysInRange, formatHours } from './capacity';
import { WorkingDay } from '@prisma/client';

// Mock Prisma
vi.mock('./prisma', () => ({
  default: {
    resource: {
      findUnique: vi.fn(),
    },
  },
}));

import prisma from './prisma';

describe('Capacity Calculation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getWorkingDaysInRange', () => {
    it('should count working days correctly for Mon-Fri week', () => {
      const start = new Date('2024-01-01'); // Monday
      const end = new Date('2024-01-05');   // Friday
      const workingDays = [1, 2, 3, 4, 5]; // Mon-Fri

      const result = getWorkingDaysInRange(start, end, workingDays);
      expect(result).toBe(5);
    });

    it('should exclude weekends', () => {
      const start = new Date('2024-01-06'); // Saturday
      const end = new Date('2024-01-07');   // Sunday
      const workingDays = [1, 2, 3, 4, 5]; // Mon-Fri

      const result = getWorkingDaysInRange(start, end, workingDays);
      expect(result).toBe(0);
    });

    it('should handle partial weeks', () => {
      const start = new Date('2024-01-03'); // Wednesday
      const end = new Date('2024-01-05');   // Friday
      const workingDays = [1, 2, 3, 4, 5]; // Mon-Fri

      const result = getWorkingDaysInRange(start, end, workingDays);
      expect(result).toBe(3);
    });
  });

  describe('formatHours', () => {
    it('should format hours correctly', () => {
      expect(formatHours(8)).toBe('8h');
      expect(formatHours(8.5)).toBe('8h 30m');
      expect(formatHours(0.5)).toBe('30m');
      expect(formatHours(0)).toBe('0m');
      expect(formatHours(1.25)).toBe('1h 15m');
    });
  });

  describe('calculateCapacity', () => {
    const mockResource = {
      id: 'resource-1',
      userId: 'user-1',
      employeeId: 'EMP-001',
      role: 'FRONTEND',
      teamId: 'team-1',
      dailyHours: 8,
      workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      isActive: true,
      user: { id: 'user-1', name: 'Test User', email: 'test@example.com', avatarUrl: null },
      team: { id: 'team-1', name: 'Test Team' },
      leaves: [],
      buffers: [
        { id: 'buffer-1', resourceId: 'resource-1', name: 'Learning', hoursPerWeek: 4, dayOfWeek: null },
        { id: 'buffer-2', resourceId: 'resource-1', name: 'Meetings', hoursPerWeek: 3, dayOfWeek: null },
      ],
      holidays: [],
      allocations: [],
    };

    it('should calculate basic capacity for a week', async () => {
      const startDate = new Date('2024-01-01'); // Monday
      const endDate = new Date('2024-01-05');   // Friday

      (prisma.resource.findUnique as vi.Mock).mockResolvedValue(mockResource);

      const result = await calculateCapacity({
        resourceId: 'resource-1',
        startDate,
        endDate,
      });

      // 5 working days * 8 hours = 40 total hours
      // Buffers: (4+3)/5 = 1.4 hours/day * 5 days = 7 hours
      // Available = 40 - 0 - 0 - 7 - 0 = 33 hours
      expect(result.totalWorkingDays).toBe(5);
      expect(result.totalWorkingHours).toBe(40);
      expect(result.bufferHours).toBe(7);
      expect(result.availableHours).toBe(33);
    });

    it('should subtract holidays from capacity', async () => {
      const startDate = new Date('2024-01-01'); // Monday
      const endDate = new Date('2024-01-05');   // Friday

      const resourceWithHoliday = {
        ...mockResource,
        holidays: [{ id: 'holiday-1', resourceId: 'resource-1', name: 'Holiday', date: new Date('2024-01-03'), isRecurring: false }],
      };

      (prisma.resource.findUnique as vi.Mock).mockResolvedValue(resourceWithHoliday);

      const result = await calculateCapacity({
        resourceId: 'resource-1',
        startDate,
        endDate,
      });

      // 40 - 8 (holiday) - 7 (buffers) = 25
      expect(result.holidayHours).toBe(8);
      expect(result.availableHours).toBe(25);
    });

    it('should subtract approved leaves from capacity', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-05');

      const resourceWithLeave = {
        ...mockResource,
        leaves: [
          { id: 'leave-1', resourceId: 'resource-1', type: 'ANNUAL', status: 'APPROVED', startDate: new Date('2024-01-02'), endDate: new Date('2024-01-02'), isHalfDay: false },
        ],
      };

      (prisma.resource.findUnique as vi.Mock).mockResolvedValue(resourceWithLeave);

      const result = await calculateCapacity({
        resourceId: 'resource-1',
        startDate,
        endDate,
      });

      // 40 - 8 (leave) - 7 (buffers) = 25
      expect(result.leaveHours).toBe(8);
      expect(result.availableHours).toBe(25);
    });

    it('should handle half-day leaves', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-05');

      const resourceWithHalfDayLeave = {
        ...mockResource,
        leaves: [
          { id: 'leave-1', resourceId: 'resource-1', type: 'ANNUAL', status: 'APPROVED', startDate: new Date('2024-01-02'), endDate: new Date('2024-01-02'), isHalfDay: true, halfDayPeriod: 'MORNING' },
        ],
      };

      (prisma.resource.findUnique as vi.Mock).mockResolvedValue(resourceWithHalfDayLeave);

      const result = await calculateCapacity({
        resourceId: 'resource-1',
        startDate,
        endDate,
      });

      // 40 - 4 (half-day leave) - 7 (buffers) = 29
      expect(result.leaveHours).toBe(4);
      expect(result.availableHours).toBe(29);
    });

    it('should calculate utilization correctly', async () => {
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-05');

      const resourceWithAllocation = {
        ...mockResource,
        allocations: [
          { id: 'alloc-1', resourceId: 'resource-1', issueId: 'issue-1', startDate: new Date('2024-01-01'), endDate: new Date('2024-01-05'), allocatedHours: 20, unit: 'HOURS', isFixed: false, issue: { id: 'issue-1', jiraId: 'TEST-1', title: 'Test', issueType: 'Story', status: 'In Progress', url: '' } },
        ],
      };

      (prisma.resource.findUnique as vi.Mock).mockResolvedValue(resourceWithAllocation);

      const result = await calculateCapacity({
        resourceId: 'resource-1',
        startDate,
        endDate,
      });

      // Allocated: 20 hours over 5 days = 4 hours/day * 5 = 20 total
      // Available: 40 - 7 (buffers) - 20 (allocated) = 13
      // Utilization: 20/40 = 50%
      expect(result.allocatedHours).toBe(20);
      expect(result.availableHours).toBe(13);
      expect(result.utilization).toBe(50);
    });
  });
});