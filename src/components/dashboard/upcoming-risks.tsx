'use client';

import { Badge } from '@/components/ui/badge';
import { cn, getRiskColor } from '@/lib/utils';
import { RiskWithContext } from '@/types';
import { AlertTriangle, Clock, User, GitBranch } from 'lucide-react';

interface UpcomingRisksProps {
  risks: RiskWithContext[];
}

const riskTypeLabels: Record<string, string> = {
  CAPACITY_SHORTFALL: 'Capacity Shortfall',
  DEPENDENCY_SLIP: 'Dependency Slip',
  OVERDUE_BREAKDOWN: 'Overdue Breakdown',
  OVERALLOCATION: 'Overallocation',
  UNPLANNED_LEAVE: 'Unplanned Leave',
  ESTIMATE_VARIANCE: 'Estimate Variance',
  MISSING_DEPENDENCY: 'Missing Dependency',
};

const riskTypeIcons: Record<string, any> = {
  CAPACITY_SHORTFALL: AlertTriangle,
  DEPENDENCY_SLIP: GitBranch,
  OVERDUE_BREAKDOWN: ClipboardList,
  OVERALLOCATION: Users,
  UNPLANNED_LEAVE: Plane,
  ESTIMATE_VARIANCE: BarChart2,
  MISSING_DEPENDENCY: Link2,
};

import { ClipboardList, Users, Plane, BarChart2, Link2 } from 'lucide-react';

export function UpcomingRisks({ risks }: UpcomingRisksProps) {
  if (risks.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-30" />
        <p className="font-medium">No active risks</p>
        <p className="text-sm">All clear for now</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {risks.map((risk) => {
        const Icon = riskTypeIcons[risk.type] || AlertTriangle;
        return (
          <div
            key={risk.id}
            className={cn(
              'p-3 rounded-lg border',
              getRiskColor(risk.severity)
            )}
          >
            <div className="flex items-start space-x-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background/50">
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm">{risk.title}</h4>
                  <Badge variant="outline" className={cn('text-xs', getRiskColor(risk.severity))}>
                    {risk.severity}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{risk.description}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                  <Badge variant="secondary" className="text-xs">
                    {riskTypeLabels[risk.type] || risk.type}
                  </Badge>
                  {risk.resource && (
                    <span className="flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {risk.resource.user.name}
                    </span>
                  )}
                  {risk.issue && (
                    <span className="flex items-center gap-1">
                      <GitBranch className="h-3 w-3" />
                      {risk.issue.jiraId}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}