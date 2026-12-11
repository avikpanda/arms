import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Providers } from '@/components/providers';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';

export const dynamic = 'force-dynamic';

export default async function DashboardLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Fetch full user data including resources
  const user = await prisma.user.findUnique({
    where: { id: (session.user as any).id },
    include: {
      resources: true,
    },
  });

  if (!user) {
    redirect('/login');
  }

  const sessionUser = {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.avatarUrl,
    role: user.role,
  };

  return (
    <Providers>
      <DashboardLayout user={sessionUser}>
        {children}
      </DashboardLayout>
    </Providers>
  );
}