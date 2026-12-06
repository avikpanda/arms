'use client';

import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { Activity } from '@/types';

interface RecentActivityProps {
  activities: Activity[];
}

const actionIcons: Record<string, string> = {
  CREATED: 'text-green-600',
  UPDATED: 'text-blue-600',
  DELETED: 'text-red-600',
  SUBMITTED: 'text-purple-600',
  APPROVED: 'text-green-600',
  REJECTED: 'text-red-600',
};

const entityIcons: Record<string, string> = {
  RESOURCE: 'Users',
  ALLOCATION: 'Calendar',
  BREAKDOWN: 'ClipboardList',
  REVIEW: 'MessageSquare',
  LEAVE: 'Plane',
  RISK: 'AlertTriangle',
};

export function RecentActivity({ activities }: RecentActivityProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <p>No recent activity</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {activities.map((activity) => (
        <div
          key={activity.id}
          className="flex items-start space-x-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
        >
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
              actionIcons[activity.action] || 'text-gray-600 bg-gray-100',
              'dark:bg-gray-800'
            )}
          >
            {/* Icon would go here based on entity type */}
            <span className="text-xs font-bold">
              {activity.action.charAt(0)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm">
              <span className="font-medium">{activity.user?.name || 'Unknown'}</span>
              {' '}
              {activity.action.toLowerCase().replace('_', ' ')}
              {' '}
              <span className="font-medium capitalize">{activity.entityType.toLowerCase()}</span>
              {activity.entityId && (
                <span className="text-muted-foreground ml-1 font-mono text-xs">
                  ({activity.entityId.slice(0, 8)})
                </span>
              )}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}