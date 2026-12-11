import { PrismaClient, UserRole, ResourceRole, WorkingDay, LeaveType, LeaveStatus, AllocationUnit, BreakdownStatus, ChecklistItemStatus, ReviewAction, RiskSeverity, RiskType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding ARMS database...');

  // Clean existing data (in reverse dependency order)
  await prisma.checklistUpdate.deleteMany();
  await prisma.reviewComment.deleteMany();
  await prisma.review.deleteMany();
  await prisma.breakdownItem.deleteMany();
  await prisma.breakdown.deleteMany();
  await prisma.allocation.deleteMany();
  await prisma.deliveryRisk.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.figmaLink.deleteMany();
  await prisma.issueDependency.deleteMany();
  await prisma.jiraIssue.deleteMany();
  await prisma.jiraProject.deleteMany();
  await prisma.leave.deleteMany();
  await prisma.holiday.deleteMany();
  await prisma.protectedBuffer.deleteMany();
  await prisma.resource.deleteMany();
  await prisma.team.deleteMany();
  await prisma.user.deleteMany();

  console.log('🗑️  Cleared existing data');

  const passwordHash = await bcrypt.hash('password123', 12);

  // ============================================
  // USERS
  // ============================================

  // Manager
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

  // Senior Developer / Reviewer
  const seniorDev = await prisma.user.upsert({
    where: { email: 'senior@arms.dev' },
    update: {},
    create: {
      email: 'senior@arms.dev',
      name: 'Sarah Senior',
      role: UserRole.SENIOR_DEVELOPER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  // Developers
  const dev1 = await prisma.user.upsert({
    where: { email: 'dev1@arms.dev' },
    update: {},
    create: {
      email: 'dev1@arms.dev',
      name: 'Alice Chen',
      role: UserRole.DEVELOPER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const dev2 = await prisma.user.upsert({
    where: { email: 'dev2@arms.dev' },
    update: {},
    create: {
      email: 'dev2@arms.dev',
      name: 'Bob Rivera',
      role: UserRole.DEVELOPER,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  console.log('✅ Users created');

  // ============================================
  // TEAMS
  // ============================================

  const platformTeam = await prisma.team.create({
    data: {
      id: 'platform-team',
      name: 'Platform Team',
      description: 'Platform engineering - infrastructure, CI/CD, developer tools',
      managerId: manager.id,
    },
  });

  console.log('✅ Teams created');

  // ============================================
  // RESOURCES
  // ============================================

  const managerResource = await prisma.resource.create({
    data: {
      userId: manager.id,
      employeeId: 'EMP-000',
      role: ResourceRole.TECH_LEAD,
      teamId: platformTeam.id,
      dailyHours: 8,
      workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
    },
  });

  const seniorResource = await prisma.resource.create({
    data: {
      userId: seniorDev.id,
      employeeId: 'EMP-001',
      role: ResourceRole.FULLSTACK,
      teamId: platformTeam.id,
      dailyHours: 8,
      workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
    },
  });

  const dev1Resource = await prisma.resource.create({
    data: {
      userId: dev1.id,
      employeeId: 'EMP-002',
      role: ResourceRole.FRONTEND,
      teamId: platformTeam.id,
      dailyHours: 8,
      workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
    },
  });

  const dev2Resource = await prisma.resource.create({
    data: {
      userId: dev2.id,
      employeeId: 'EMP-003',
      role: ResourceRole.BACKEND,
      teamId: platformTeam.id,
      dailyHours: 8,
      workingDays: [WorkingDay.MONDAY, WorkingDay.TUESDAY, WorkingDay.WEDNESDAY, WorkingDay.THURSDAY, WorkingDay.FRIDAY],
    },
  });

  console.log('✅ Resources created');

  // ============================================
  // PROTECTED BUFFERS
  // ============================================

  await Promise.all(
    [managerResource, seniorResource, dev1Resource, dev2Resource].map((resource) =>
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

  console.log('✅ Protected buffers created');

  // ============================================
  // JIRA PROJECTS AND ISSUES
  // ============================================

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
        assigneeEmail: dev1.email,
        startDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 86400000),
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
        description: 'Implement the visual planner with drag and drop rescheduling',
        status: 'In Progress',
        assigneeEmail: dev1.email,
        startDate: new Date(Date.now() + 7 * 86400000),
        dueDate: new Date(Date.now() + 21 * 86400000),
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
        assigneeEmail: dev2.email,
        startDate: new Date(Date.now() + 14 * 86400000),
        dueDate: new Date(Date.now() + 28 * 86400000),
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
        assigneeEmail: dev2.email,
        startDate: new Date(),
        dueDate: new Date(Date.now() + 14 * 86400000),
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
        assigneeEmail: seniorDev.email,
        startDate: new Date(Date.now() + 21 * 86400000),
        dueDate: new Date(Date.now() + 28 * 86400000),
        storyPoints: 3,
        originalEstimate: 8,
        url: 'https://company.atlassian.net/browse/ARMS-105',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-106' },
      update: {},
      create: {
        jiraId: 'ARMS-106',
        projectId: jiraProject.id,
        issueType: 'Bug',
        title: 'Capacity calculation rounding error',
        description: 'Rounding errors in weekly capacity totals',
        status: 'To Do',
        assigneeEmail: dev1.email,
        startDate: new Date(Date.now() + 3 * 86400000),
        dueDate: new Date(Date.now() + 7 * 86400000),
        storyPoints: 2,
        originalEstimate: 4,
        url: 'https://company.atlassian.net/browse/ARMS-106',
      },
    }),
    prisma.jiraIssue.upsert({
      where: { jiraId: 'ARMS-107' },
      update: {},
      create: {
        jiraId: 'ARMS-107',
        projectId: jiraProject.id,
        issueType: 'Task',
        title: 'Delivery risk dashboard',
        description: 'Build delivery risk identification and tracking dashboard',
        status: 'To Do',
        assigneeEmail: seniorDev.email,
        startDate: new Date(Date.now() + 10 * 86400000),
        dueDate: new Date(Date.now() + 17 * 86400000),
        storyPoints: 5,
        originalEstimate: 16,
        url: 'https://company.atlassian.net/browse/ARMS-107',
      },
    }),
  ]);

  console.log('✅ Jira issues created');

  // ============================================
  // ALLOCATIONS
  // ============================================

  await Promise.all([
    prisma.allocation.create({
      data: {
        id: 'alloc-1',
        resourceId: dev1Resource.id,
        issueId: issues[0].id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 30 * 86400000),
        allocatedHours: 32,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.create({
      data: {
        id: 'alloc-2',
        resourceId: dev1Resource.id,
        issueId: issues[1].id,
        startDate: new Date(Date.now() + 7 * 86400000),
        endDate: new Date(Date.now() + 21 * 86400000),
        allocatedHours: 24,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.create({
      data: {
        id: 'alloc-3',
        resourceId: dev2Resource.id,
        issueId: issues[2].id,
        startDate: new Date(Date.now() + 14 * 86400000),
        endDate: new Date(Date.now() + 28 * 86400000),
        allocatedHours: 16,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.create({
      data: {
        id: 'alloc-4',
        resourceId: dev2Resource.id,
        issueId: issues[3].id,
        startDate: new Date(),
        endDate: new Date(Date.now() + 14 * 86400000),
        allocatedHours: 24,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
    prisma.allocation.create({
      data: {
        id: 'alloc-5',
        resourceId: seniorResource.id,
        issueId: issues[4].id,
        startDate: new Date(Date.now() + 21 * 86400000),
        endDate: new Date(Date.now() + 28 * 86400000),
        allocatedHours: 8,
        unit: AllocationUnit.HOURS,
        createdBy: manager.id,
      },
    }),
  ]);

  console.log('✅ Allocations created');

  // ============================================
  // BREAKDOWNS
  // ============================================

  const breakdown1 = await prisma.breakdown.create({
    data: {
      id: 'breakdown-1',
      issueId: issues[0].id,
      developerId: dev1.id,
      reviewerId: seniorDev.id,
      status: BreakdownStatus.APPROVED,
      totalEstimatedHours: 40,
      submittedAt: new Date(Date.now() - 5 * 86400000),
      reviewedAt: new Date(Date.now() - 3 * 86400000),
      approvedAt: new Date(Date.now() - 2 * 86400000),
    },
  });

  const breakdown2 = await prisma.breakdown.create({
    data: {
      id: 'breakdown-2',
      issueId: issues[1].id,
      developerId: dev1.id,
      reviewerId: seniorDev.id,
      status: BreakdownStatus.UNDER_REVIEW,
      totalEstimatedHours: 24,
      submittedAt: new Date(Date.now() - 1 * 86400000),
    },
  });

  const breakdown3 = await prisma.breakdown.create({
    data: {
      id: 'breakdown-3',
      issueId: issues[2].id,
      developerId: dev2.id,
      reviewerId: seniorDev.id,
      status: BreakdownStatus.DRAFT,
      totalEstimatedHours: 16,
    },
  });

  const breakdown4 = await prisma.breakdown.create({
    data: {
      id: 'breakdown-4',
      issueId: issues[3].id,
      developerId: dev2.id,
      reviewerId: seniorDev.id,
      status: BreakdownStatus.DRAFT,
      totalEstimatedHours: 24,
    },
  });

  console.log('✅ Breakdowns created');

  // ============================================
  // BREAKDOWN ITEMS
  // ============================================

  await prisma.breakdownItem.createMany({
    data: [
      // Breakdown 1 - Approved
      { breakdownId: breakdown1.id, title: 'Requirement analysis', description: 'Analyze capacity requirements and constraints', estimatedHours: 8, order: 0, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(Date.now() - 4 * 86400000) },
      { breakdownId: breakdown1.id, title: 'Architecture design', description: 'Design capacity calculation architecture', estimatedHours: 12, order: 1, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(Date.now() - 3 * 86400000) },
      { breakdownId: breakdown1.id, title: 'Core implementation', description: 'Implement capacity calculation logic', estimatedHours: 12, order: 2, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(Date.now() - 1 * 86400000) },
      { breakdownId: breakdown1.id, title: 'Unit tests', description: 'Write unit tests for capacity functions', estimatedHours: 8, order: 3, status: ChecklistItemStatus.COMPLETED, completedAt: new Date(Date.now() - 1 * 86400000) },

      // Breakdown 2 - Under Review
      { breakdownId: breakdown2.id, title: 'Setup drag-drop library', description: 'Install and configure @dnd-kit', estimatedHours: 4, order: 0, status: ChecklistItemStatus.COMPLETED },
      { breakdownId: breakdown2.id, title: 'Build timeline grid', description: 'Week columns, resource rows, allocation bars', estimatedHours: 10, order: 1, status: ChecklistItemStatus.IN_PROGRESS },
      { breakdownId: breakdown2.id, title: 'Drag-drop interactions', description: 'Drag to move/resize allocations', estimatedHours: 6, order: 2, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown2.id, title: 'Over-allocation warnings', description: 'Visual indicators for capacity exceeded', estimatedHours: 4, order: 3, status: ChecklistItemStatus.NOT_STARTED },

      // Breakdown 3 - Draft
      { breakdownId: breakdown3.id, title: 'Requirement analysis', description: 'Analyze breakdown requirements', estimatedHours: 4, order: 0, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown3.id, title: 'Breakdown checklist', description: 'Create engineering checklist items', estimatedHours: 6, order: 1, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown3.id, title: 'Estimate hours', description: 'Estimate effort for each item', estimatedHours: 4, order: 2, status: ChecklistItemStatus.NOT_STARTED },

      // Breakdown 4 - Draft
      { breakdownId: breakdown4.id, title: 'API integration', description: 'Integrate with Jira API', estimatedHours: 12, order: 0, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown4.id, title: 'Testing', description: 'Write integration tests', estimatedHours: 8, order: 1, status: ChecklistItemStatus.NOT_STARTED },
      { breakdownId: breakdown4.id, title: 'Documentation', description: 'Write integration documentation', estimatedHours: 4, order: 2, status: ChecklistItemStatus.NOT_STARTED },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Breakdown items created');

  // ============================================
  // REVIEWS
  // ============================================

  await prisma.review.createMany({
    data: [
      { breakdownId: breakdown1.id, reviewerId: seniorDev.id, action: ReviewAction.APPROVE, comment: 'Looks good. Architecture is solid and test coverage is comprehensive.' },
      { breakdownId: breakdown2.id, reviewerId: seniorDev.id, action: ReviewAction.COMMENT, comment: 'Please add tests for drag-drop edge cases and accessibility.' },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Reviews created');

  // ============================================
  // DELIVERY RISKS
  // ============================================

  await prisma.deliveryRisk.createMany({
    data: [
      {
        type: RiskType.CAPACITY_SHORTFALL,
        severity: RiskSeverity.HIGH,
        title: 'Frontend capacity shortfall',
        description: 'Alice has 120% planned utilization next week due to ARMS-101 and ARMS-102 overlap. Capacity shortfall of 8 hours.',
        resourceId: dev1Resource.id,
        issueId: issues[1].id,
      },
      {
        type: RiskType.DEPENDENCY_SLIP,
        severity: RiskSeverity.MEDIUM,
        title: 'Capacity engine blocks timeline UI',
        description: 'ARMS-102 cannot start until ARMS-101 capacity API is ready. If capacity engine slips, timeline UI will be delayed.',
        issueId: issues[1].id,
      },
      {
        type: RiskType.UNPLANNED_LEAVE,
        severity: RiskSeverity.HIGH,
        title: 'Bob on sick leave',
        description: 'Backend developer unavailable for 2 days due to sick leave. ARMS-103 at risk of delay.',
        resourceId: dev2Resource.id,
        issueId: issues[2].id,
      },
      {
        type: RiskType.OVERALLOCATION,
        severity: RiskSeverity.MEDIUM,
        title: 'Bob overallocated',
        description: 'Bob has 125% allocation across ARMS-103 and ARMS-104. Needs reallocation.',
        resourceId: dev2Resource.id,
        issueId: issues[2].id,
      },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Delivery risks created');

  // ============================================
  // ACTIVITIES
  // ============================================

  await prisma.activity.createMany({
    data: [
      { userId: manager.id, action: 'CREATED', entityType: 'RESOURCE', entityId: managerResource.id, newData: { name: 'Alex Manager' } },
      { userId: manager.id, action: 'CREATED', entityType: 'RESOURCE', entityId: seniorResource.id, newData: { name: 'Sarah Senior' } },
      { userId: manager.id, action: 'CREATED', entityType: 'RESOURCE', entityId: dev1Resource.id, newData: { name: 'Alice Chen' } },
      { userId: manager.id, action: 'CREATED', entityType: 'RESOURCE', entityId: dev2Resource.id, newData: { name: 'Bob Rivera' } },
      { userId: manager.id, action: 'CREATED', entityType: 'ALLOCATION', entityId: 'alloc-1', newData: { issue: 'ARMS-101', hours: 32 } },
      { userId: manager.id, action: 'CREATED', entityType: 'ALLOCATION', entityId: 'alloc-2', newData: { issue: 'ARMS-102', hours: 24 } },
      { userId: dev1.id, action: 'SUBMITTED', entityType: 'BREAKDOWN', entityId: breakdown1.id, newData: { issue: 'ARMS-101', hours: 40 } },
      { userId: seniorDev.id, action: 'APPROVED', entityType: 'BREAKDOWN', entityId: breakdown1.id, newData: { issue: 'ARMS-101' } },
      { userId: dev1.id, action: 'SUBMITTED', entityType: 'BREAKDOWN', entityId: breakdown2.id, newData: { issue: 'ARMS-102', hours: 24 } },
    ],
    skipDuplicates: true,
  });

  console.log('✅ Activities created');

  console.log('\n✅ Database seeded successfully!\n');
  console.log('📧 Demo Credentials:');
  console.log('   Manager:     manager@arms.dev / password123');
  console.log('   Senior Dev:  senior@arms.dev / password123');
  console.log('   Developer 1: dev1@arms.dev / password123 (Alice Chen)');
  console.log('   Developer 2: dev2@arms.dev / password123 (Bob Rivera)');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });