'use client';

'use client';

import { ResourceWithCapacity } from '@/types';
import { UserRole } from '@prisma/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn, formatHours, getInitials, getUtilizationPercentage } from '@/lib/utils';
import { MoreHorizontal, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface ResourcesTableProps {
  resources: ResourceWithCapacity[];
  userRole: UserRole;
}

export function ResourcesTable({ resources, userRole }: ResourcesTableProps) {
  const canManage = userRole === 'MANAGER';

  if (resources.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No resources found</p>
          {canManage && (
            <Button variant="outline" className="mt-4" onClick={() => (document.getElementById('resource-form-dialog') as HTMLDialogElement)?.showModal()}>
              Add your first resource
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Engineering Resources ({resources.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-hidden">
          <table className="w-full" role="table">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Resource</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Role</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Team</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Capacity</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Allocated</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Utilization</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Upcoming Leave</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {resources.map((resource) => (
                <tr key={resource.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={resource.user.avatarUrl || undefined} alt={resource.user.name || ''} />
                        <AvatarFallback name={resource.user.name || resource.user.email} />
                      </Avatar>
                      <div>
                        <p className="font-medium">{resource.user.name || 'Unnamed'}</p>
                        <p className="text-xs text-muted-foreground">{resource.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary">{resource.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {resource.team?.name || <span className="text-muted-foreground">No team</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-1 text-sm">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{resource.dailyHours}h/day × {resource.workingDays.length} days</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-1 text-sm">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{formatHours(resource.allocatedHours || 0)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="w-32">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${getUtilizationPercentage(resource.allocatedHours || 0, resource.capacity || 1)}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {getUtilizationPercentage(resource.allocatedHours || 0, resource.capacity || 1)}%
                      </p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {resource.leaves && resource.leaves.length > 0 ? (
                      <div className="space-y-1 max-h-16 overflow-y-auto">
                        {resource.leaves.slice(0, 3).map((leave) => (
                          <Badge key={leave.id} variant="outline" className="text-xs gap-1">
                            <Calendar className="h-2.5 w-2.5" />
                            {format(new Date(leave.startDate), 'MMM d')} - {format(new Date(leave.endDate), 'MMM d')}
                            {leave.isHalfDay && ' (½)'}
                          </Badge>
                        ))}
                        {resource.leaves.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{resource.leaves.length - 3} more
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">No upcoming leave</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canManage && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => console.log('Edit', resource.id)}>
                            Edit Resource
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => console.log('View Capacity', resource.id)}>
                            View Capacity Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => console.log('Manage Leave', resource.id)}>
                            Manage Leave
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => console.log('Deactivate', resource.id)}>
                            Deactivate
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}