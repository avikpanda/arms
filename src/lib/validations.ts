import { z } from 'zod';
import { ResourceRole, WorkingDay, LeaveType, LeaveStatus, AllocationUnit, BreakdownStatus, ChecklistItemStatus, ReviewAction, UserRole } from '@prisma/client';

// Resource validations
export const resourceSchema = z.object({
  userId: z.string().cuid('Invalid user ID'),
  employeeId: z.string().min(1, 'Employee ID is required').max(50),
  role: z.nativeEnum(ResourceRole),
  teamId: z.string().cuid().nullable().optional(),
  dailyHours: z.number().min(1).max(24).default(8),
  workingDays: z.array(z.nativeEnum(WorkingDay)).min(1, 'At least one working day required').default([
    WorkingDay.MONDAY,
    WorkingDay.TUESDAY,
    WorkingDay.WEDNESDAY,
    WorkingDay.THURSDAY,
    WorkingDay.FRIDAY,
  ]),
});

export const resourceUpdateSchema = resourceSchema.partial().omit({ userId: true });

// Team validations
export const teamSchema = z.object({
  name: z.string().min(2, 'Team name must be at least 2 characters').max(100),
  description: z.string().max(500).optional(),
  managerId: z.string().cuid('Invalid manager ID'),
});

export const teamUpdateSchema = teamSchema.partial();

// Leave validations
export const leaveBaseSchema = z.object({
  resourceId: z.string().cuid('Invalid resource ID'),
  type: z.nativeEnum(LeaveType),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isHalfDay: z.boolean().default(false),
  halfDayPeriod: z.enum(['MORNING', 'AFTERNOON']).nullable().optional(),
  reason: z.string().max(1000).optional(),
});

export const leaveSchema = leaveBaseSchema
  .refine((data) => data.endDate >= data.startDate, {
    message: 'End date must be after or equal to start date',
    path: ['endDate'],
  })
  .refine((data) => {
    if (data.isHalfDay && !data.halfDayPeriod) return false;
    return true;
  }, {
    message: 'Half day period is required when isHalfDay is true',
    path: ['halfDayPeriod'],
  });

export const leaveUpdateSchema = leaveBaseSchema.partial().omit({ resourceId: true });

// Allocation validations
export const allocationBaseSchema = z.object({
  resourceId: z.string().cuid('Invalid resource ID'),
  issueId: z.string().cuid('Invalid issue ID'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  allocatedHours: z.number().min(0.25, 'Minimum allocation is 0.25 hours'),
  unit: z.nativeEnum(AllocationUnit).default(AllocationUnit.HOURS),
  isFixed: z.boolean().default(false),
});

export const allocationSchema = allocationBaseSchema.refine((data) => data.endDate >= data.startDate, {
  message: 'End date must be after or equal to start date',
  path: ['endDate'],
});

export const allocationUpdateSchema = allocationBaseSchema.partial().omit({ resourceId: true, issueId: true });

// Breakdown validations
export const breakdownItemSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().max(2000).optional(),
  estimatedHours: z.number().min(0.25, 'Minimum estimate is 0.25 hours').max(200, 'Maximum estimate per item is 200 hours'),
  order: z.number().int().min(0).default(0),
});

export const breakdownSchema = z.object({
  issueId: z.string().cuid('Invalid issue ID'),
  items: z.array(breakdownItemSchema).min(1, 'At least one breakdown item is required'),
});

export const breakdownItemUpdateSchema = breakdownItemSchema.partial();

// Review validations
export const reviewCommentSchema = z.object({
  itemId: z.string().cuid().nullable().optional(),
  content: z.string().min(1, 'Comment cannot be empty').max(5000),
});

export const reviewSchema = z.object({
  breakdownId: z.string().cuid('Invalid breakdown ID'),
  action: z.nativeEnum(ReviewAction),
  comment: z.string().max(5000).optional(),
  itemComments: z.array(z.object({
    itemId: z.string().cuid(),
    comment: z.string().max(5000),
  })).optional(),
});

// Checklist update validations
export const checklistUpdateSchema = z.object({
  itemId: z.string().cuid('Invalid item ID'),
  status: z.nativeEnum(ChecklistItemStatus),
  hoursSpent: z.number().min(0).max(500).nullable().optional(),
  comment: z.string().max(2000).optional(),
});

// Holiday validations
export const holidaySchema = z.object({
  resourceId: z.string().cuid('Invalid resource ID'),
  name: z.string().min(1, 'Holiday name is required').max(100),
  date: z.coerce.date(),
  isRecurring: z.boolean().default(false),
});

// Protected buffer validations
export const bufferSchema = z.object({
  resourceId: z.string().cuid('Invalid resource ID'),
  name: z.string().min(1, 'Buffer name is required').max(100),
  hoursPerWeek: z.number().min(0).max(40),
  dayOfWeek: z.nativeEnum(WorkingDay).nullable().optional(),
});

export const bufferUpdateSchema = bufferSchema.partial().omit({ resourceId: true });

// User validations
export const userUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.nativeEnum(UserRole).optional(),
  avatarUrl: z.string().url().nullable().optional(),
});

// Jira sync validations
export const jiraSyncSchema = z.object({
  projectKeys: z.array(z.string()).optional(),
  forceFullSync: z.boolean().default(false),
});

// Zoho sync validations
export const zohoSyncSchema = z.object({
  employeeIds: z.array(z.string()).optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});

// Figma link validations
export const figmaLinkSchema = z.object({
  issueId: z.string().cuid('Invalid issue ID'),
  name: z.string().min(1).max(200),
  url: z.string().url('Invalid Figma URL'),
  thumbnailUrl: z.string().url().nullable().optional(),
});

// Notification preferences
export const notificationPreferencesSchema = z.object({
  emailOnRisk: z.boolean().default(true),
  emailOnReview: z.boolean().default(true),
  emailOnAllocationChange: z.boolean().default(false),
  inAppOnRisk: z.boolean().default(true),
  inAppOnReview: z.boolean().default(true),
  inAppOnAllocationChange: z.boolean().default(true),
});

// Type exports
export type ResourceFormData = z.infer<typeof resourceSchema>;
export type ResourceUpdateData = z.infer<typeof resourceUpdateSchema>;
export type TeamFormData = z.infer<typeof teamSchema>;
export type TeamUpdateData = z.infer<typeof teamUpdateSchema>;
export type LeaveFormData = z.infer<typeof leaveSchema>;
export type LeaveUpdateData = z.infer<typeof leaveUpdateSchema>;
export type AllocationFormData = z.infer<typeof allocationSchema>;
export type AllocationUpdateData = z.infer<typeof allocationUpdateSchema>;
export type BreakdownFormData = z.infer<typeof breakdownSchema>;
export type BreakdownItemFormData = z.infer<typeof breakdownItemSchema>;
export type BreakdownItemUpdateData = z.infer<typeof breakdownItemUpdateSchema>;
export type ReviewFormData = z.infer<typeof reviewSchema>;
export type ReviewCommentData = z.infer<typeof reviewCommentSchema>;
export type ChecklistUpdateData = z.infer<typeof checklistUpdateSchema>;
export type HolidayFormData = z.infer<typeof holidaySchema>;
export type BufferFormData = z.infer<typeof bufferSchema>;
export type BufferUpdateData = z.infer<typeof bufferUpdateSchema>;
export type UserUpdateData = z.infer<typeof userUpdateSchema>;
export type JiraSyncData = z.infer<typeof jiraSyncSchema>;
export type ZohoSyncData = z.infer<typeof zohoSyncSchema>;
export type FigmaLinkData = z.infer<typeof figmaLinkSchema>;
export type NotificationPreferencesData = z.infer<typeof notificationPreferencesSchema>;