'use client';

import { BreakdownWithItems } from '@/types';
import { UserRole } from '@prisma/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, format, formatHours, getStatusColor } from '@/lib/utils';
import { MoreHorizontal, Plus, ClipboardList, AlertTriangle, Clock, CheckCircle, XCircle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';

interface BreakdownsTableProps {
  breakdowns: BreakdownWithItems[];
  userRole: UserRole;
}

const statusConfig: Record<string, { icon: any; label: string }> = {
  DRAFT: { icon: ClipboardList, label: 'Draft' },
  SUBMITTED: { icon: AlertTriangle, label: 'Submitted' },
  UNDER_REVIEW: { icon: Clock, label: 'Under Review' },
  CHANGES_REQUESTED: { icon: XCircle, label: 'Changes Requested' },
  APPROVED: { icon: CheckCircle, label: 'Approved' },
  REJECTED: { icon: XCircle, label: 'Rejected' },
};

export function BreakdownsTable({ breakdowns, userRole }: BreakdownsTableProps) {
  const canReview = userRole === 'SENIOR_DEVELOPER' || userRole === 'MANAGER';
  const isDeveloper = userRole === 'DEVELOPER';

  if (breakdowns.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">
            {isDeveloper
              ? 'No breakdowns assigned to you'
              : canReview
              ? 'No breakdowns awaiting review'
              : 'No breakdowns found'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Breakdowns ({breakdowns.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full" role="table">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Issue</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Developer</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Reviewer</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Items</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Est. Hours</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Progress</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Submitted</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {breakdowns.map((breakdown) => {
                const config = statusConfig[breakdown.status] || { icon: ClipboardList, label: breakdown.status };
                const completedItems = breakdown.items.filter((i) => i.status === 'COMPLETED').length;
                const progress = breakdown.items.length > 0 ? (completedItems / breakdown.items.length) * 100 : 0;

                return (
                  <tr key={breakdown.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium">{breakdown.issue.jiraId}: {breakdown.issue.title}</p>
                        <p className="text-xs text-muted-foreground">{breakdown.issue.issueType} • Due: {breakdown.issue.dueDate ? format(new Date(breakdown.issue.dueDate), 'MMM d, yyyy') : '—'}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={breakdown.developer?.avatarUrl || undefined} alt="" />
                          <AvatarFallback name={breakdown.developer?.name || ''} />
                        </Avatar>
                        <span className="text-sm">{breakdown.developer?.name || 'Unknown'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {breakdown.reviewer ? (
                        <span className="text-sm">{breakdown.reviewer.name}</span>
                      ) : (
                        <span className="text-muted-foreground text-sm">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={cn('gap-1', getStatusColor(breakdown.status))}>
                        <config.icon className="h-3 w-3" />
                        {config.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm">{breakdown.items.length}</td>
                    <td className="px-4 py-3 text-sm font-mono">{formatHours(breakdown.totalEstimatedHours)}</td>
                    <td className="px-4 py-3">
                      <div className="w-32">
                        <div className="h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{Math.round(progress)}%</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {breakdown.submittedAt ? formatDistanceToNow(new Date(breakdown.submittedAt), { addSuffix: true }) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{breakdown.issue.jiraId}</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => console.log('View', breakdown.id)}>
                            View Details
                          </DropdownMenuItem>
                          {breakdown.status === 'DRAFT' && isDeveloper && (
                            <>
                              <DropdownMenuItem onClick={() => console.log('Edit', breakdown.id)}>
                                Edit Breakdown
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => console.log('Submit', breakdown.id)}>
                                Submit for Review
                              </DropdownMenuItem>
                            </>
                          )}
                          {breakdown.status === 'UNDER_REVIEW' && canReview && (
                            <>
                              <DropdownMenuItem onClick={() => console.log('Approve', breakdown.id)}>
                                Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => console.log('Request Changes', breakdown.id)}>
                                Request Changes
                              </DropdownMenuItem>
                            </>
                          )}
                          {breakdown.status === 'CHANGES_REQUESTED' && isDeveloper && (
                            <DropdownMenuItem onClick={() => console.log('Resubmit', breakdown.id)}>
                              Resubmit
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => console.log('View in Jira', breakdown.issue.jiraId)}>
                            Open in Jira
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}