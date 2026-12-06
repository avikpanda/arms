import { PrismaClient, UserRole, ResourceRole, WorkingDay, LeaveType, LeaveStatus, AllocationUnit, BreakdownStatus, ChecklistItemStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create users
  const passwordHash = await bcrypt.hash('password123', 12);

  const manager = await prisma.user.upsert({
    where: { email: 'manager@arms.dev' },
    update: {},
    create: {
      email: 'manager@arms.dev',
      name: 'Alex Manager',
      role: UserRole.MANAGER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const senior1 = await prisma.user.upsert({
    where: { email: 'senior1@arms.dev' },
    update: {},
    create: {
      email: 'senior1@arms.dev',
      name: 'Sarah Senior',
      role: UserRole.SENIOR_DEVELOPER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const senior2 = await prisma.user.upsert({
    where: { email: 'senior2@arms.dev' },
    update: {},
    create: {
      email: 'senior2@arms.dev',
      name: 'Mike Senior',
      role: UserRole.SENIOR_DEVELOPER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const developers = await Promise.all([
    prisma.user.upsert({
      where: { email: 'dev1@arms.dev' },
      update: {},
      create: { email: 'dev1@arms.dev', name: 'Alice Developer', role: UserRole.DEVELOPER, passwordHash, emailVerified: new Date() },
    }),
    prisma.user.upsert({
      where: { email: 'dev2@arms.dev' },
      update: {},
      create: { email: 'dev2@arms.dev', name: 'Bob Developer', role: UserRole.DEVELOPER, passwordHash, emailVerified: new Date() },
    }),
    prisma.user.upsert({
      where: { email: 'dev3@arms.dev' },
      update: {},
      create: { email: 'dev3@arms.dev', name: 'Carol Developer', role: UserRole.DEVELOPER, passwordHash, emailVerified: new Date() },
    }),
    prisma.user.upsert({
      where: { email: 'dev4@arms.dev' },
      update: {},
      create: { email: 'dev4@arms.dev', name: 'David Developer', role: UserRole.DEVELOPER, passwordHash, emailVerified: new Date() },
    }),
    prisma.user.upsert({
      where: { email: 'dev5@arms.dev' },
      update: {},
      create: { email: 'dev5@arms.dev', name: 'Eve Developer', role: UserRole.DEVELOPER, passwordHash, emailVerified: new Date() },
    }),
  ]);

  // Create teams
  const frontendTeam = await prisma.team.upsert({
    where: { id: 'frontend-team' },
    update: {},
    create: {
      id: 'frontend-team',
      name: 'Frontend Team',
      description: 'React, TypeScript, Next.js specialists',
      managerId: manager.id,
    },
  });

  const backendTeam = await prisma.team.upsert({
    where: { id: 'backend-team' },
    update: {},
    create: {
      id: 'backend-team',
      name: 'Backend Team',
      description: 'Node.js, Go, PostgreSQL specialists',
      managerId: manager.id,
    },
  });

  const platformTeam = await prisma.team.upsert({
    where: { id: 'platform-team' },
    update: {},
    create: {
      id: 'platform-team',
      name: 'Platform Team',
      description: 'DevOps, Infrastructure, CI/CD',
      managerId: manager.id,
    },
  });

  // Create resources
  const resources = await Promise.all([
    prisma.resource.upsert({
      where: { userId: developers[0].id },
      update: {},
      create: {
        userId: developers[0].id,
        employeeId: 'EMP-001',
        role: ResourceRole.FRONTEND,
        teamId: frontendTeam.id,
        dailyHours: 8,
        workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      },
    }),
    prisma.resource.upsert({
      where: { userId: developers[1].id },
      update: {},
      create: {
        userId: developers[1].id,
        employeeId: 'EMP-002',
        role: ResourceRole.FRONTEND,
        teamId: frontendTeam.id,
        dailyHours: 8,
        workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      },
    }),
    prisma.resource.upsert({
      where: { userId: developers[2].id },
      update: {},
      create: {
        userId: developers[2].id,
        employeeId: 'EMP-003',
        role: ResourceRole.BACKEND,
        teamId: backendTeam.id,
        dailyHours: 8,
        workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      },
    }),
    prisma.resource.upsert({
      where: { userId: developers[3].id },
      update: {},
      create: {
        userId: developers[3].id,
        employeeId: 'EMP-004',
        role: ResourceRole.BACKEND,
        teamId: backendTeam.id,
        dailyHours: 8,
        workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      },
    }),
    prisma.resource.upsert({
      where: { userId: developers[4].id },
      update: {},
      create: {
        userId: developers[4].id,
        employeeId: 'EMP-005',
        role: ResourceRole.DEVOPS,
        teamId: platformTeam.id,
        dailyHours: 8,
        workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
      },
    }),
  ]);

  // Create protected buffers
  await Promise.all(
    resources.map((resource) =>
      prisma.protectedBuffer.createMany({
        data: [
          { resourceId: resource.id, name: 'Learning & Development', hoursPerWeek: 4 },
          { resourceId: resource.id, name: 'Code Reviews', hoursPerWeek: 3 },
          { resourceId: resource.id, name: 'Meetings & Ceremonies', hoursPerWeek: 5 },
        ],
        skipDuplicates: true,
      })
    )
  );

  // Create holidays
  const now = new Date();
  const holidays = [
    { name: 'New Year', date: new Date(now.getFullYear(), 0, 1) },
    { name: 'Independence Day', date: new Date(now.getFullYear(), 6, 4) },
    { name: 'Thanksgiving', date: new Date(now.getFullYear(), 10, 28) },
    { name: 'Christmas', date: new Date(now.getFullYear(), 11, 25) },
  ];

  await Promise.all(
    resources.map((resource) =>
      prisma.holiday.createMany({
        data: holidays.map((h) => ({ resourceId: resource.id, name: h.name, date: h.date, isRecurring: true })),
        skipDuplicates: true,
      })
    )
  );

  // Create leaves
  const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const endOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0);

  await prisma.leave.createMany({
    data: [
      { resourceId: resources[0].id, type: LeaveType.ANNUAL, status: LeaveStatus.APPROVED, startDate: new Date(startOfNextMonth.getTime() + 3 * 86400000), endDate: new Date(startOfNextMonth.getTime() + 7 * 86400000), reason: 'Vacation' },
      { resourceId: resources[2].id, type: LeaveType.SICK, status: LeaveStatus.APPROVED, startDate: new Date(startOfNextMonth.getTime() + 10 * 86400000), endDate: new Date(startOfNextMonth.getTime() + 11 * 86400000), reason: 'Medical leave' },
      { resourceId: resources[4].id, type: LeaveType.PERSONAL, status: LeaveStatus.PENDING, startDate: new Date(startOfNextMonth.getTime() + 15 * 86400000), endDate: new Date(startOfNextMonth.getTime() + 15 * 86400000), isHalfDay: true, halfDayPeriod: 'MORNING', reason: 'Personal appointment' },
    ],
    skipDuplicates: true,
  });

  // Create Jira projects
  const jiraProject = await prisma.jiraProject.upsert({
    where: { key: 'ARMS' },
    update: {},
    create: {
      jiraId: '10000',
      key: 'ARMS',
      name: 'ARMS Platform',
      url: 'https://company.atlassian.net/browse/ARMS',
    },
  });

  // Create Jira issues
  const issues = await Promise.all([
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-101' },
      update: {},
      create: {
        jiraId: 'ARMS-101',
        projectId: jiraProject.id,
        issueType: 'Epic',
        title: 'Resource Capacity Planning Engine',
        description: 'Build the core capacity calculation engine',
        status: 'In Progress',
        assigneeEmail: developers[0].email,
        startDate: new Date(),
        dueDate: new Date(now.getTime() + 30 * 86400000),
        storyPoints: 13,
        originalEstimate: 40,
        url: 'https://company.atlassian.net/browse/ARMS-101',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-102' },
      update: {},
      create: {
        jiraId: 'ARMS-102',
        projectId: jiraProject.id,
        issueType: 'Story',
        title: 'Timeline UI with drag-drop allocations',
        description: 'Implement the visual planner with drag and drop',
        status: 'To Do',
        assigneeEmail: developers[1].email,
        startDate: new Date(now.getTime() + 7 * 86400000),
        dueDate: new Date(now.getTime() + 21 * 86400000),
        storyPoints: 8,
        originalEstimate: 24,
        url: 'https://company.atlassian.net/browse/ARMS-102',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-103' },
      update: {},
      create: {
        jiraId: 'ARMS-103',
        projectId: jiraProject.id,
        issueType: 'Story',
        title: 'Engineering breakdown workflow',
        description: 'Developer breakdown submission and senior review flow',
        status: 'To Do',
        assigneeEmail: developers[2].email,
        startDate: new Date(now.getTime() + 14 * 86400000),
        dueDate: new Date(now.getTime() + 28 * 86400000),
        storyPoints: 5,
        originalEstimate: 16,
        url: 'https://company.atlassian.net/browse/ARMS-103',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-104' },
      update: {},
      create: {
        jiraId: 'ARMS-104',
        projectId: jiraProject.id,
        issueType: 'Story',
        title: 'Jira integration sync',
        description: 'Sync issues, assignees, dates from Jira',
        status: 'In Progress',
        assigneeEmail: developers[3].email,
        startDate: new Date(),
        dueDate: new Date(now.getTime() + 14 * 86400000),
        storyPoints: 8,
        originalEstimate: 24,
        url: 'https://company.atlassian.net/browse/ARMS-104',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-105' },
      update: {},
      create: {
        jiraId: 'ARMS-105',
        projectId: jiraProject.id,
        issueType: 'Task',
        title: 'Zoho People leave sync',
        description: 'Sync approved leaves from Zoho People',
        status: 'To Do',
        assigneeEmail: developers[4].email,
        startDate: new Date(now.getTime() + 21 * 86400000),
        dueDate: new Date(now.getTime() + 28 * 86400000),
        storyPoints: 3,
        originalEstimate: 8,
        url: 'https://company.atlassian.net/browse/ARMS-105',
      },
    }),
  ]);

  // Create allocations
  await Promise.all([
    prisma.allocation.upsert({
      where: { id: 'alloc-1' },
      update: {},
      create: {
        id: 'alloc-1',
        resourceId: resources[0].id,
        issueId: issues[0].id,
        startDate: new Date(),
        endDate: new Date(now.getTime() + 30 * 86400000),
        allocatedHours: 32,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.upsert({
      where: { id: 'alloc-2' },
      update: {},
      create: {
        id: 'alloc-2',
        resourceId: resources[1].id,
        issueId: issues[1].id,
        startDate: new Date(now.getTime() + 7 * 86400000),
        endDate: new Date(now.getTime() + 21 * 86400000),
        allocatedHours: 24,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.upsert({
      where: { id: 'alloc-3' },
      update: {},
      create: {
        id: 'alloc-3',
        resourceId: resources[2].id,
        issueId: issues[2].id,
        startDate: new Date(now.getTime() + 14 * 86400000),
        endDate: new Date(now.getTime() + 28 * 86400000),
        allocatedHours: 16,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.upsert({
      where: { id: 'alloc-4' },
      update: {},
      create: {
        id: 'alloc-4',
        resourceId: resources[3].id,
        issueId: issues[3].id,
        startDate: new Date(),
        endDate: new Date(now.getTime() + 14 * 86400000),
        allocatedHours: 24,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.upsert({
      where: { id: 'alloc-5' },
      update: {},
      create: {
        id: 'alloc-5',
        resourceId: resources[4].id,
        issueId: issues[4].id,
        startDate: new Date(now.getTime() + 21 * 86400000),
        endDate: new Date(now.getTime() + 28 * 86400000),
        allocatedHours: 8,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
  ]);

  // Create breakdowns
  const breakdown1 = await prisma.breakdown.upsert({
    where: { id: 'breakdown-1' },
    update: {},
    create: {
      id: 'breakdown-1',
      issueId: issues[0].id,
      developerId: resources[0].id,
      reviewerId: senior1.id,
      status: BreakdownStatus.APPROVED,
      totalEstimatedHours: 40,
      submittedAt: new Date(now.getTime() - 5 * 86400000),
      reviewedAt: new Date(now.getTime() - 3 * 86400000),
      approvedAt: new Date(now.getTime() - 2 * 86400000),
    },
  });

  const breakdown2 = await prisma.breakdown.upsert({
    where: { id: 'breakdown-2' },
    update: {},
    create: {
      id: 'breakdown-2',
      issueId: issues[1].id,
      developerId: resources[1].id,
      reviewerId: senior1.id,
      status: BreakdownStatus.UNDER_REVIEW,
      totalEstimatedHours: 24,
      submittedAt: new Date(now.getTime() - 1 * 86400000),
    },
  });

  const breakdown3 = await prisma.breakdown.upsert({
    where: { id: 'breakdown-3' },
    update: {},
    create: {
      id: 'breakdown-3',
      issueId: issues[2].id,
      developerId: resources[2].id,
      reviewerId: senior2.id,
      status: BreakdownStatus.DRAFT,
      totalEstimatedHours: 16,
    },
  });

  // Create breakdown items
  await prisma.breakdownItem.createMany({
    data: [
      { breakdownId: breakdown1.id, title: 'Design capacity calculation algorithm', description: 'Core algorithm for working days, leaves, buffers', estimatedHours: 8, order: 0, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(now.getTime() - 2 * 86400000) },
      { breakdownId: breakdown1.id, title: 'Implement daily capacity calculation', description: 'Per-day breakdown with holidays and leaves', estimatedHours: 12, order: 1, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(now.getTime() - 1 * 86400000) },
      { breakdownId: breakdown1.id, title: 'Weekly aggregation API', description: 'API endpoint for weekly capacity view', estimatedHours: 6, order: 2, status: ChecklistItemStatus.IN_PROGRESS, startedAt: new Date() },
      { breakdownId: breakdown1.id, title: 'Unit tests for capacity engine', description: 'Comprehensive test coverage', estimatedHours: 8, order: 3, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown1.id, title: 'Integration with resource planner', description: 'Connect capacity to timeline UI', estimatedHours: 6, order: 4, status: ChecklistItemStatus.NOT_STARTED },

      { breakdownId: breakdown2.id, title: 'Setup @dnd-kit for drag-drop', description: 'Install and configure drag-drop library', estimatedHours: 4, order: 0, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown2.id, title: 'Build timeline grid component', description: 'Week columns, resource rows, allocation bars', estimatedHours: 10, order: 1, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown2.id, title: 'Implement allocation drag-drop', description: 'Drag to move/resize allocations', estimatedHours: 6, order: 2, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown2.id, title: 'Over-allocation warnings', description: 'Visual indicators when capacity exceeded', estimatedHours: 4, order: 3, status: ChecklistItemStatus.NOT_STARTED },

      { breakdownId: breakdown3.id, title: 'Breakdown submission form', description: 'Checklist builder with hours estimation', estimatedHours: 6, order: 0, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown3.id, title: 'Senior review workflow', description: 'Comment, suggest changes, approve/reject', estimatedHours: 6, order: 1, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown3.id, title: 'Progress tracking', description: 'Checklist item status updates', estimatedHours: 4, order: 2, status: ChecklistItemStatus.NOT_STARTED },
    ],
    skipDuplicates: true,
  });

  // Create reviews
  await prisma.review.createMany({
    data: [
      { breakdownId: breakdown1.id, reviewerId: senior1.id, action: 'APPROVE', comment: 'Looks good. Algorithm is solid and tests cover edge cases.' },
      { breakdownId: breakdown2.id, reviewerId: senior1.id, action: 'COMMENT', comment: 'Please add tests for the drag-drop edge cases.' },
    ],
    skipDuplicates: true,
  });

  // Create Figma links
  await prisma.figmaLink.createMany({
    data: [
      { issueId: issues[0].id, name: 'Capacity Engine Architecture', url: 'https://figma.com/file/abc123/capacity-engine' },
      { issueId: issues[1].id, name: 'Timeline UI Mockups', url: 'https://figma.com/file/def456/timeline-ui' },
      { issueId: issues[2].id, name: 'Breakdown Workflow Designs', url: 'https://figma.com/file/ghi789/breakdown-workflow' },
    ],
    skipDuplicates: true,
  });

  // Create issue dependencies
  await prisma.issueDependency.createMany({
    data: [
      { blockingId: issues[0].id, blockedId: issues[1].id, dependencyType: 'BLOCKS' },
      { blockingId: issues[0].id, blockedId: issues[2].id, dependencyType: 'BLOCKS' },
      { blockingId: issues[3].id, blockedId: issues[4].id, dependencyType: 'RELATES' },
    ],
    skipDuplicates: true,
  });

  // Create delivery risks
  await prisma.deliveryRisk.createMany({
    data: [
      { type: 'CAPACITY_SHORTFALL', severity: 'HIGH', title: 'Frontend capacity exceeded', description: 'Alice has 120% utilization next week due to ARMS-101 and ARMS-102 overlap', resourceId: resources[0].id, issueId: issues[1].id },
      { type: 'DEPENDENCY_SLIP', severity: 'MEDIUM', title: 'Capacity engine blocks timeline UI', description: 'ARMS-102 cannot start until ARMS-101 capacity API is ready', issueId: issues[1].id },
      { type: 'UNPLANNED_LEAVE', severity: 'HIGH', title: 'Bob on sick leave', description: 'Backend developer unavailable for 2 days, ARMS-103 at risk', resourceId: resources[2].id, issueId: issues[2].id },
    ],
    skipDuplicates: true,
  });

  // Create activities
  await prisma.activity.createMany({
    data: [
      { userId: manager.id, action: 'CREATED', entityType: 'RESOURCE', entityId: resources[0].id, newData: { name: 'Alice Developer' } },
      { userId: manager.id, action: 'CREATED', entityType: 'ALLOCATION', entityId: 'alloc-1', newData: { issue: 'ARMS-101', hours: 32 } },
      { userId: developers[0].id, action: 'SUBMITTED', entityType: 'BREAKDOWN', entityId: breakdown1.id, newData: { issue: 'ARMS-101', hours: 40 } },
      { userId: senior1.id, action: 'APPROVED', entityType: 'BREAKDOWN', entityId: breakdown1.id, newData: { issue: 'ARMS-101' } },
      { userId: developers[1].id, action: 'SUBMITTED', entityType: 'BREAKDOWN', entityId: breakdown2.id, newData: { issue: 'ARMS-102', hours: 24 } },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Database seeded successfully!');
  console.log(`
📧 Test Accounts:
  Manager:     manager@arms.dev / password123
  Senior Dev:  senior1@arms.dev / password123
  Senior Dev:  senior2@arms.dev / password123
  Developer:   dev1@arms.dev / password123
  Developer:   dev2@arms.dev / password123
  Developer:   dev3@arms.dev / password123
  Developer:   dev4@arms.dev / password123
  Developer:   dev5@arms.dev / password123
  `);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });