import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { DashboardStats } from '@/components/dashboard/stats';
import { RecentActivity } from '@/components/dashboard/recent-activity';
import { UpcomingRisks } from '@/components/dashboard/upcoming-risks';
import { TeamUtilization } from '@/components/dashboard/team-utilization';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { UserRole } from '@prisma/client';

async function getDashboardData(userId: string, role: UserRole) {
  const isManager = role === 'MANAGER';
  const isSenior = role === 'SENIOR_DEVELOPER';

  // Get user's resources (if developer) or team resources (if manager/senior)
  let resourceIds: string[] = [];
  
  if (role === 'DEVELOPER') {
    const resource = await prisma.resource.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (resource) resourceIds = [resource.id];
  } else {
    const resources = await prisma.resource.findMany({
      where: isManager ? {} : { 
        // Seniors see resources they review
        breakdownsReviewed: { some: { reviewerId: userId } }
      },
      select: { id: true },
    });
    resourceIds = resources.map(r => r.id);
  }

  const [
    totalResources,
    activeAllocations,
    pendingBreakdowns,
    pendingReviews,
    openRisks,
    criticalRisks,
    recentActivities,
    upcomingRisks,
    teamUtilization,
  ] = await Promise.all([
    prisma.resource.count({ where: { id: { in: resourceIds }, isActive: true } }),
    prisma.allocation.count({
      where: {
        resourceId: { in: resourceIds },
        endDate: { gte: new Date() },
      },
    }),
    prisma.breakdown.count({
      where: {
        developerId: { in: resourceIds.map(id => 
          // This is a simplification - in reality we'd need to join
        )},
        status: { in: ['DRAFT', 'SUBMITTED'] },
      },
    }),
    prisma.review.count({
      where: {
        reviewerId: userId,
        breakdown: { status: 'UNDER_REVIEW' },
      },
    }),
    prisma.deliveryRisk.count({
      where: { isResolved: false, resourceId: { in: resourceIds } },
    }),
    prisma.deliveryRisk.count({
      where: { isResolved: false, severity: 'CRITICAL', resourceId: { in: resourceIds } },
    }),
    prisma.activity.findMany({
      where: { 
        OR: [
          { userId },
          { entityType: 'RESOURCE', entityId: { in: resourceIds } },
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { user: { select: { name: true, email: true } } },
    }),
    prisma.deliveryRisk.findMany({
      where: { isResolved: false, resourceId: { in: resourceIds } },
      orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
      take: 5,
      include: {
        resource: { include: { user: { select: { name: true } } } },
        issue: { select: { jiraId: true, title: true } },
      },
    }),
    // Team utilization would be calculated from capacity service
    Promise.resolve([] as any[]),
  ]);

  return {
    stats: {
      totalResources,
      activeResources: totalResources, // Simplified
      totalAllocations: activeAllocations,
      overallocatedResources: 0, // Would calculate from capacity
      pendingBreakdowns: role === 'DEVELOPER' ? pendingBreakdowns : 0,
      pendingReviews: isSenior ? pendingReviews : 0,
      openRisks,
      criticalRisks,
      teamUtilization: 0, // Would calculate
    },
    recentActivities,
    upcomingRisks,
    teamUtilization,
  };
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const userRole = (session.user as any).role as UserRole;
  const data = await getDashboardData((session.user as any).id, userRole);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your team's capacity, allocations, and delivery health
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <DashboardStats stats={data.stats} role={userRole} />

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <RecentActivity activities={data.recentActivities} />
          </CardContent>
        </Card>

        {/* Upcoming Risks */}
        <Card>
          <CardHeader>
            <CardTitle>Top Risks</CardTitle>
          </CardHeader>
          <CardContent>
            <UpcomingRisks risks={data.upcomingRisks} />
          </CardContent>
        </Card>

        {/* Team Utilization (Manager only) */}
        {userRole === 'MANAGER' && (
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Team Utilization Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <TeamUtilization data={data.teamUtilization} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}