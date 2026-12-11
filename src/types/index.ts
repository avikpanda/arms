import { UserRole, ResourceRole, WorkingDay, LeaveType, LeaveStatus, AllocationUnit, BreakdownStatus, ChecklistItemStatus, ReviewAction, RiskSeverity, RiskType, IntegrationProvider, SyncStatus, ProtectedBuffer } from '@prisma/client';

// Extended session user
export interface SessionUser {
  id: string;
  email: string;
  name?: string | null;
  image?: string | null;
  role: UserRole;
}

// Resource with computed fields
export interface ResourceWithCapacity {
  id: string;
  userId: string;
  employeeId: string;
  role: ResourceRole;
  teamId: string | null;
  dailyHours: number;
  workingDays: WorkingDay[];
  isActive: boolean;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  };
  team?: {
    id: string;
    name: string;
  } | null;
  // Computed
  capacity?: number;
  allocatedHours?: number;
  availableHours?: number;
  utilization?: number;
  leaves?: LeaveWithDetails[];
  buffers?: ProtectedBuffer[];
}

// Leave with resource info
export interface LeaveWithDetails {
  id: string;
  type: LeaveType;
  status: LeaveStatus;
  startDate: Date;
  endDate: Date;
  isHalfDay: boolean;
  halfDayPeriod: string | null;
  hours: number;
}

// Allocation with issue details
export interface AllocationWithDetails {
  id: string;
  resourceId: string;
  issueId: string;
  startDate: Date;
  endDate: Date;
  allocatedHours: number;
  unit: AllocationUnit;
  isFixed: boolean;
  issue: {
    id: string;
    jiraId: string;
    title: string;
    issueType: string;
    status: string;
    url: string;
  };
}

// Breakdown with items
export interface BreakdownWithItems {
  id: string;
  issueId: string;
  developerId: string;
  reviewerId: string | null;
  status: BreakdownStatus;
  totalEstimatedHours: number;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  approvedAt: Date | null;
  issue: {
    id: string;
    jiraId: string;
    title: string;
    issueType: string;
    status: string;
    dueDate: Date | null;
    url: string;
  };
  developer: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  } | null;
  reviewer?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  items: BreakdownItemWithUpdates[];
  reviews: ReviewWithComments[];
}

export interface BreakdownItemWithUpdates {
  id: string;
  breakdownId: string;
  title: string;
  description: string | null;
  estimatedHours: number;
  order: number;
  status: ChecklistItemStatus;
  actualHours: number | null;
  startedAt: Date | null;
  completedAt: Date | null;
  updates: ChecklistUpdate[];
}

export interface ChecklistUpdate {
  id: string;
  itemId: string;
  authorId: string;
  status: ChecklistItemStatus;
  hoursSpent: number | null;
  comment: string | null;
  createdAt: Date;
  author: {
    id: string;
    name: string | null;
    email: string;
  };
}

export interface ReviewWithComments {
  id: string;
  breakdownId: string;
  reviewerId: string;
  action: ReviewAction;
  comment: string | null;
  createdAt: Date;
  reviewer: {
    id: string;
    name: string | null;
    email: string;
  };
  comments: ReviewComment[];
}

export interface ReviewComment {
  id: string;
  reviewId: string;
  itemId: string | null;
  authorId: string;
  content: string;
  createdAt: Date;
  author: {
    id: string;
    name: string | null;
    email: string;
  };
}

// Activity
export interface Activity {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldData: unknown;
  newData: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  user: {
    id?: string;
    name: string | null;
    email: string;
  } | null;
}

// Risk with context
export interface RiskWithContext {
  id: string;
  type: RiskType;
  severity: RiskSeverity;
  title: string;
  description: string;
  resourceId: string | null;
  issueId: string | null;
  allocationId: string | null;
  breakdownId: string | null;
  metadata: Record<string, unknown> | null;
  isResolved: boolean;
  createdAt: Date;
  resource?: {
    id: string;
    user: { name: string | null; email: string };
  } | null;
  issue?: {
    id: string;
    jiraId: string;
    title: string;
  } | null;
}

// Capacity calculation types
export interface CapacityBreakdown {
  totalWorkingHours: number;
  holidayHours: number;
  leaveHours: number;
  bufferHours: number;
  allocatedHours: number;
  availableHours: number;
  utilization: number;
}

export interface WeeklyCapacity {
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
  allocations: AllocationWithDetails[];
}

// Jira types
export interface JiraIssueData {
  id: string;
  key: string;
  fields: {
    summary: string;
    description: any;
    issuetype: { name: string; id: string };
    status: { name: string; id: string; category?: { key: string } };
    assignee?: { emailAddress: string; displayName: string };
    reporter?: { emailAddress: string; displayName: string };
    created: string;
    updated: string;
    duedate?: string;
    customfield_10016?: number; // Story points
    timeoriginalestimate?: number;
    timeestimate?: number;
    timespent?: number;
    parent?: { key: string; id: string; fields: { summary: string } };
    subtasks?: Array<{ key: string; id: string; fields: { summary: string } }>;
  };
}

export interface JiraProjectData {
  id: string;
  key: string;
  name: string;
  projectTypeKey: string;
}

// Zoho People types
export interface ZohoLeaveRecord {
  ID: string;
  Employee_ID: string;
  Leave_Type: string;
  Status: string;
  From_Date: string;
  To_Date: string;
  Is_Half_Day: boolean;
  Half_Day_Session?: string;
  Reason?: string;
  Approved_By?: string;
  Approved_On?: string;
}

// Figma types
export interface FigmaFile {
  key: string;
  name: string;
  thumbnail_url: string;
  last_modified: string;
  version: string;
}

export interface FigmaNode {
  id: string;
  name: string;
  type: string;
  absolute_bounding_box?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Form types
export interface ResourceFormData {
  userId: string;
  employeeId: string;
  role: ResourceRole;
  teamId: string | null;
  dailyHours: number;
  workingDays: WorkingDay[];
}

export interface AllocationFormData {
  resourceId: string;
  issueId: string;
  startDate: Date;
  endDate: Date;
  allocatedHours: number;
  unit: AllocationUnit;
  isFixed: boolean;
}

export interface BreakdownFormData {
  issueId: string;
  items: BreakdownItemFormData[];
}

export interface BreakdownItemFormData {
  title: string;
  description: string;
  estimatedHours: number;
  order: number;
}

export interface ReviewFormData {
  breakdownId: string;
  action: ReviewAction;
  comment: string;
  itemComments: Array<{
    itemId: string;
    comment: string;
  }>;
}

export interface LeaveFormData {
  resourceId: string;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  isHalfDay: boolean;
  halfDayPeriod: 'MORNING' | 'AFTERNOON' | null;
  reason: string;
}

// Dashboard types
export interface DashboardStats {
  totalResources: number;
  activeResources: number;
  totalAllocations: number;
  overallocatedResources: number;
  pendingBreakdowns: number;
  pendingReviews: number;
  openRisks: number;
  criticalRisks: number;
  teamUtilization: number;
}

export interface TeamHealthMetric {
  teamId: string;
  teamName: string;
  utilization: number;
  overallocatedCount: number;
  pendingBreakdowns: number;
  openRisks: number;
  criticalRisks: number;
  trend: 'up' | 'down' | 'stable';
}

// Chart data types
export interface CapacityChartData {
  date: string;
  capacity: number;
  allocated: number;
  available: number;
}

export interface UtilizationChartData {
  resource: string;
  utilization: number;
  capacity: number;
  allocated: number;
}