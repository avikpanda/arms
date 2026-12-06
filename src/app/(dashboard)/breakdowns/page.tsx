import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { BreakdownsTable } from '@/components/breakdowns/breakdowns-table';
import { BreakdownDetailDialog } from '@/components/breakdowns/breakdown-detail-dialog';

async function getBreakdowns(userId: string, role: UserRole) {
  const isManager = role === 'MANAGER';
  const isSenior = role === 'SENIOR_DEVELOPER';
  const isDeveloper = role === 'DEVELOPER';

  let where: any = {};

  if (isDeveloper) {
    // Developer sees their own breakdowns
    const resource = await prisma.resource.findUnique({ where: { userId }, select: { id: true } });
    if (resource) {
      where.developerId = resource.id;
    }
  } else if (isSenior) {
    // Senior sees breakdowns they review
    where.reviewerId = userId;
  }
  // Manager sees all

  const breakdowns = await prisma.breakdown.findMany({
    where,
    include: {
      issue: { select: { jiraId: true, title: true, issueType: true, status: true, dueDate: true } },
      developer: { include: { user: { select: { name: true, email: true, avatarUrl: true } } } },
      reviewer: { select: { name: true, email: true } },
      items: { orderBy: { order: 'asc' } },
      reviews: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });

  return breakdowns;
}

export default async function BreakdownsPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const userRole = (session.user as any).role as UserRole;
  const breakdowns = await getBreakdowns((session.user as any).id, userRole);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Engineering Breakdowns</h1>
        <p className="text-muted-foreground">
          {userRole === 'DEVELOPER'
            ? 'Your assigned stories requiring engineering breakdown'
            : userRole === 'SENIOR_DEVELOPER'
            ? 'Breakdowns awaiting your review'
            : 'All engineering breakdowns across the team'}
        </p>
      </div>

      <BreakdownsTable breakdowns={breakdowns} userRole={userRole} />
      <BreakdownDetailDialog />
    </div>
  );
}