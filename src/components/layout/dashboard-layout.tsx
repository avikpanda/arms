'use client';

import { Sidebar } from './sidebar';
import { Header } from './header';
import { cn } from '@/lib/utils';
import { SessionUser } from '@/types';
import { ReactNode } from 'react';

interface DashboardLayoutProps {
  user: SessionUser;
  children: ReactNode;
}

export function DashboardLayout({ user, children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar user={user} />
      <div className={cn('lg:pl-64', 'transition-all duration-200')}>
        <Header user={user} />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}