import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { calculateCapacity, calculateWeeklyCapacities } from '@/lib/capacity';
import { UserRole } from '@prisma/client';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRole = (session.user as any).role as UserRole;
  const userId = (session.user as any).id;

  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get('resourceId');
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const weeks = searchParams.get('weeks');

  try {
    // Determine which resources to calculate for
    let resourceIds: string[] = [];

    if (resourceId) {
      resourceIds = [resourceId];
    } else if (userRole === 'DEVELOPER') {
      const resource = await prisma.resource.findUnique({
        where: { userId },
        select: { id: true },
      });
      if (resource) resourceIds = [resource.id];
    } else {
      const resources = await prisma.resource.findMany({
        where: { isActive: true },
        select: { id: true },
      });
      resourceIds = resources.map((r) => r.id);
    }

    if (weeks) {
      // Weekly capacity view
      const weekCount = parseInt(weeks, 10) || 12;
      const results = await Promise.all(
        resourceIds.map((id) => calculateWeeklyCapacities(id, weekCount))
      );
      return NextResponse.json(results.flat());
    }

    if (startDate && endDate) {
      // Specific date range
      const results = await Promise.all(
        resourceIds.map((id) =>
          calculateCapacity({
            resourceId: id,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
          })
        )
      );
      return NextResponse.json(results);
    }

    // Default: next 12 weeks
    const results = await Promise.all(
      resourceIds.map((id) => calculateWeeklyCapacities(id, 12))
    );
    return NextResponse.json(results.flat());
  } catch (error) {
    console.error('Failed to calculate capacity:', error);
    return NextResponse.json({ error: 'Failed to calculate capacity' }, { status: 500 });
  }
}