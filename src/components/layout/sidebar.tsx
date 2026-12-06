// @ts-nocheck
'use client';

import { NavigationMenu, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from '@/components/ui/navigation-menu';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Calendar,
  ClipboardList,
  AlertTriangle,
  Settings,
  Clock,
  BarChart2,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SessionUser } from '@/types';

interface SidebarProps {
  user: SessionUser;
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['MANAGER', 'SENIOR_DEVELOPER', 'DEVELOPER'] },
  { name: 'Resources', href: '/dashboard/resources', icon: Users, roles: ['MANAGER', 'SENIOR_DEVELOPER'] },
  { name: 'Capacity Planner', href: '/dashboard/planner', icon: Calendar, roles: ['MANAGER'] },
  { name: 'Breakdowns', href: '/dashboard/breakdowns', icon: ClipboardList, roles: ['MANAGER', 'SENIOR_DEVELOPER', 'DEVELOPER'] },
  { name: 'Delivery Risks', href: '/dashboard/risks', icon: AlertTriangle, roles: ['MANAGER', 'SENIOR_DEVELOPER'] },
  { name: 'Team Health', href: '/dashboard/health', icon: BarChart2, roles: ['MANAGER'] },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings, roles: ['MANAGER'] },
];

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const userRole = user.role;

  const filteredNav = navigation.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r bg-card transition-all duration-200 lg:translate-x-0">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 shrink-0 items-center justify-center border-b px-4">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Users className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold">ARMS</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4 overflow-y-auto">
          <NavigationMenu>
            <NavigationMenuList>
              {filteredNav.map((item) => (
                <NavigationMenuItem key={item.name}>
                  <Link
                    href={item.href}
                    className={cn(
                      'flex h-10 w-full items-center justify-center rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      'hover:bg-accent hover:text-accent-foreground',
                      pathname === item.href
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground'
                    )}
                  >
                    <item.icon className="mr-3 h-5 w-5" aria-hidden="true" />
                    {item.name}
                  </Link>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </nav>

        {/* User info */}
        <div className="border-t p-4">
          <div className="flex items-center space-x-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
              {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium">{user.name || 'User'}</p>
              <p className="truncate text-xs text-muted-foreground capitalize">{user.role.toLowerCase().replace('_', ' ')}</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}