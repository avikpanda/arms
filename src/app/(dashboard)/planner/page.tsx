import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { PlannerView } from '@/components/planner/planner-view';

async function getPlannerData(userId: string, role: UserRole) {
  const isManager = role === 'MANAGER';

  const [resources, allocations, issues] = await Promise.all([
    prisma.resource.findMany({
      where: { isActive: true, ...(isManager ? {} : { userId }) },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        team: { select: { id: true, name: true } },
        allocations: {
          where: { endDate: { gte: new Date() } },
          include: { issue: { select: { jiraId: true, title: true, issueType: true, status: true, dueDate: true } } },
        },
        leaves: { where: { status: 'APPROVED', endDate: { gte: new Date() } } },
      },
      orderBy: { user: { name: 'asc' } },
    }),
    prisma.allocation.findMany({
      where: { endDate: { gte: new Date() } },
      include: {
        resource: { include: { user: { select: { name: true } } } },
        issue: { select: { id: true, jiraId: true, title: true, issueType: true, status: true, dueDate: true, url: true } },
      },
    }),
    prisma.jiraIssue.findMany({
      where: { status: { notIn: ['Done', 'Closed', 'Resolved'] } },
      select: { id: true, jiraId: true, title: true, issueType: true, status: true, dueDate: true, assigneeEmail: true },
      take: 200,
    }),
  ]);

  return { resources: resources as any, allocations, issues: issues as any };
}

export default async function PlannerPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== 'MANAGER') redirect('/dashboard');

  const data = await getPlannerData((session.user as any).id, userRole);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Capacity Planner</h1>
        <p className="text-muted-foreground">Drag and drop to allocate resources across timeline</p>
      </div>

      <PlannerView
        resources={data.resources}
        allocations={data.allocations}
        issues={data.issues}
      />
    </div>
  );
}