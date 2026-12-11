import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';
import { ResourcesTable } from '@/components/resources/resources-table';
import { ResourceFormDialog } from '@/components/resources/resource-form-dialog';
import { AddResourceButton } from '@/components/resources/add-resource-button';

export const dynamic = 'force-dynamic';

async function getResources(userId: string, role: UserRole) {
  if (role === 'DEVELOPER') {
    return prisma.resource.findMany({
      where: { userId, isActive: true },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        team: { select: { id: true, name: true } },
        leaves: { where: { status: 'APPROVED', endDate: { gte: new Date() } }, take: 5 },
        allocations: { where: { endDate: { gte: new Date() } }, take: 5, include: { issue: { select: { jiraId: true, title: true } } } },
        buffers: true,
      },
      orderBy: { user: { name: 'asc' } },
    });
  }

  return prisma.resource.findMany({
    where: { isActive: true },
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      team: { select: { id: true, name: true } },
      leaves: { where: { status: 'APPROVED', endDate: { gte: new Date() } }, take: 5 },
      allocations: { where: { endDate: { gte: new Date() } }, take: 5, include: { issue: { select: { jiraId: true, title: true } } } },
      buffers: true,
    },
    orderBy: { user: { name: 'asc' } },
  });
}

export default async function ResourcesPage() {
  const session = await auth();
  if (!session?.user) redirect('/login');

  const userRole = (session.user as any).role as UserRole;
  const resources = await getResources((session.user as any).id, userRole) as any;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
          <p className="text-muted-foreground">Manage engineering resources and capacity</p>
        </div>
        {(userRole === 'MANAGER') && (
          <AddResourceButton />
        )}
      </div>

      <ResourcesTable resources={resources} userRole={userRole} />
      <ResourceFormDialog />
    </div>
  );
}