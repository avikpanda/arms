import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { resourceSchema } from '@/lib/validations';
import { UserRole } from '@prisma/client';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRole = (session.user as any).role as UserRole;
  const userId = (session.user as any).id;

  try {
    let resources;

    if (userRole === 'DEVELOPER') {
      resources = await prisma.resource.findMany({
        where: { userId, isActive: true },
        include: {
          user: { select: { name: true, email: true, avatarUrl: true } },
          team: { select: { name: true } },
          leaves: { where: { status: 'APPROVED', endDate: { gte: new Date() } } },
          allocations: { where: { endDate: { gte: new Date() } }, include: { issue: { select: { jiraId: true, title: true } } } },
          buffers: true,
        },
        orderBy: { user: { name: 'asc' } },
      });
    } else {
      resources = await prisma.resource.findMany({
        where: { isActive: true },
        include: {
          user: { select: { name: true, email: true, avatarUrl: true } },
          team: { select: { name: true } },
          leaves: { where: { status: 'APPROVED', endDate: { gte: new Date() } } },
          allocations: { where: { endDate: { gte: new Date() } }, include: { issue: { select: { jiraId: true, title: true } } } },
          buffers: true,
        },
        orderBy: { user: { name: 'asc' } },
      });
    }

    return NextResponse.json(resources);
  } catch (error) {
    console.error('Failed to fetch resources:', error);
    return NextResponse.json({ error: 'Failed to fetch resources' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userRole = (session.user as any).role as UserRole;
  if (userRole !== 'MANAGER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validated = resourceSchema.parse(body);

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: validated.userId },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if employeeId is unique
    const existing = await prisma.resource.findUnique({
      where: { employeeId: validated.employeeId },
    });

    if (existing) {
      return NextResponse.json({ error: 'Employee ID already exists' }, { status: 400 });
    }

    const resource = await prisma.resource.create({
      data: {
        userId: validated.userId,
        employeeId: validated.employeeId,
        role: validated.role,
        teamId: validated.teamId || null,
        dailyHours: validated.dailyHours,
        workingDays: validated.workingDays,
      },
      include: {
        user: { select: { name: true, email: true, avatarUrl: true } },
        team: { select: { name: true } },
      },
    });

    // Log activity
    await prisma.activity.create({
      data: {
        userId: (session.user as any).id,
        action: 'CREATED',
        entityType: 'RESOURCE',
        entityId: resource.id,
        newData: resource,
      },
    });

    return NextResponse.json(resource, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json({ error: 'Invalid input', details: error }, { status: 400 });
    }
    console.error('Failed to create resource:', error);
    return NextResponse.json({ error: 'Failed to create resource' }, { status: 500 });
  }
}