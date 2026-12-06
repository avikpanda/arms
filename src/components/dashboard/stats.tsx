'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn, getStatusColor } from '@/lib/utils';
import { Users, Briefcase, ClipboardList, AlertTriangle, TrendingUp } from 'lucide-react';
import { DashboardStatsProps } from './types';

const statCards = [
  { key: 'totalResources', label: 'Total Resources', icon: Users, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
  { key: 'activeAllocations', label: 'Active Allocations', icon: Briefcase, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
  { key: 'pendingBreakdowns', label: 'Pending Breakdowns', icon: ClipboardList, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
  { key: 'pendingReviews', label: 'Pending Reviews', icon: ClipboardList, color: 'text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30' },
  { key: 'openRisks', label: 'Open Risks', icon: AlertTriangle, color: 'text-red-600 bg-red-100 dark:bg-red-900/30' },
  { key: 'criticalRisks', label: 'Critical Risks', icon: AlertTriangle, color: 'text-red-700 bg-red-100 dark:bg-red-900/30' },
  { key: 'teamUtilization', label: 'Team Utilization', icon: TrendingUp, color: 'text-green-600 bg-green-100 dark:bg-green-900/30', suffix: '%' },
];

export function DashboardStats({ stats, role }: DashboardStatsProps) {
  const visibleStats = statCards.filter(s => {
    if (role === 'DEVELOPER') return ['totalResources', 'activeAllocations', 'pendingBreakdowns', 'openRisks'].includes(s.key);
    if (role === 'SENIOR_DEVELOPER') return ['totalResources', 'activeAllocations', 'pendingReviews', 'openRisks', 'criticalRisks'].includes(s.key);
    return true;
  });

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {visibleCards.map(({ key, label, icon: Icon, color, suffix }) => {
        const value = stats[key as keyof typeof stats] ?? 0;
        return (
          <Card key={key}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{label}</p>
                  <p className="text-2xl font-bold mt-1">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                    {suffix}
                  </p>
                </div>
                <div className={cn('p-3 rounded-xl', color)}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              {key === 'teamUtilization' && (
                <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

const visibleCards = statCards; // Reference for mapping