'use client';

import { useState } from 'react';
import { BreakdownWithItems, BreakdownItemWithUpdates } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn, formatHours, getStatusColor } from '@/lib/utils';
import { ClipboardList, Clock, CheckCircle, XCircle, AlertTriangle, MessageSquare, User, ChevronDown, ChevronUp, Plus, Edit, Trash2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { formatDistanceToNow } from 'date-fns';

interface BreakdownDetailDialogProps {
  breakdown?: BreakdownWithItems;
  onClose: () => void;
}

const statusIcons: Record<string, any> = {
  NOT_STARTED: ClipboardList,
  IN_PROGRESS: Clock,
  BLOCKED: AlertTriangle,
  COMPLETED: CheckCircle,
  SKIPPED: XCircle,
};

export function BreakdownDetailDialog({ breakdown, onClose }: BreakdownDetailDialogProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'items' | 'reviews' | 'activity'>('overview');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  if (!breakdown) return null;

  const completedItems = breakdown.items.filter((i) => i.status === 'COMPLETED').length;
  const progress = breakdown.items.length > 0 ? (completedItems / breakdown.items.length) * 100 : 0;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-lg">{breakdown.issue.jiraId}: {breakdown.issue.title}</DialogTitle>
              <p className="text-sm text-muted-foreground">{breakdown.issue.issueType} • {breakdown.issue.status}</p>
            </div>
            <Badge variant="outline" className={cn(getStatusColor(breakdown.status))}>
              {breakdown.status.replace('_', ' ')}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="items">Checklist ({breakdown.items.length})</TabsTrigger>
            <TabsTrigger value="reviews">Reviews ({breakdown.reviews.length})</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Estimated Hours</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{formatHours(breakdown.totalEstimatedHours)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>{completedItems} of {breakdown.items.length} items completed</span>
                      <span className="font-medium">{Math.round(progress)}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Developer</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={breakdown.developer.user.avatarUrl || undefined} alt="" />
                    <AvatarFallback name={breakdown.developer.user.name || ''} />
                  </Avatar>
                  <div>
                    <p className="font-medium">{breakdown.developer.user.name}</p>
                    <p className="text-sm text-muted-foreground">{breakdown.developer.user.email}</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Reviewer</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center space-x-3">
                  {breakdown.reviewer ? (
                    <>
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={breakdown.reviewer.image || undefined} alt="" />
                        <AvatarFallback name={breakdown.reviewer.name || ''} />
                      </Avatar>
                      <div>
                        <p className="font-medium">{breakdown.reviewer.name}</p>
                        <p className="text-sm text-muted-foreground">{breakdown.reviewer.email}</p>
                      </div>
                    </>
                  ) : (
                    <Badge variant="secondary">Unassigned</Badge>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <TimelineItem
                    icon={ClipboardList}
                    title="Breakdown Created"
                    time={breakdown.createdAt}
                    description="Engineering breakdown initiated"
                  />
                  {breakdown.submittedAt && (
                    <TimelineItem
                      icon={MessageSquare}
                      title="Submitted for Review"
                      time={breakdown.submittedAt}
                      description="Sent to senior developer for review"
                    />
                  )}
                  {breakdown.reviewedAt && (
                    <TimelineItem
                      icon={CheckCircle}
                      title="Review Completed"
                      time={breakdown.reviewedAt}
                      description={`Status: ${breakdown.status}`}
                    />
                  )}
                  {breakdown.approvedAt && (
                    <TimelineItem
                      icon={CheckCircle}
                      title="Approved"
                      time={breakdown.approvedAt}
                      description="Breakdown approved and ready for execution"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="items" className="mt-4">
            <ScrollArea className="h-[500px]">
              <div className="space-y-2">
                {breakdown.items.map((item, index) => (
                  <BreakdownItemCard
                    key={item.id}
                    item={item}
                    index={index}
                    isExpanded={expandedItems.has(item.id)}
                    onToggle={() => {
                      setExpandedItems((prev) => {
                        const next = new Set(prev);
                        if (next.has(item.id)) next.delete(item.id);
                        else next.add(item.id);
                        return next;
                      });
                    }}
                    onUpdateStatus={(status) => console.log('Update status', item.id, status)}
                    onAddUpdate={() => console.log('Add update', item.id)}
                  />
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="reviews" className="mt-4 space-y-4">
            {breakdown.reviews.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p>No reviews yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {breakdown.reviews.map((review) => (
                  <Card key={review.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={review.reviewer.image || undefined} alt="" />
                            <AvatarFallback name={review.reviewer.name || ''} />
                          </Avatar>
                          <div>
                            <p className="font-medium">{review.reviewer.name}</p>
                            <p className="text-sm text-muted-foreground">{formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className={cn(getStatusColor(review.action))}>
                          {review.action}
                        </Badge>
                      </div>
                      {review.comment && (
                        <p className="mt-3 text-sm">{review.comment}</p>
                      )}
                      {review.comments.length > 0 && (
                        <div className="mt-3 space-y-2 border-l-2 pl-4 ml-11">
                          {review.comments.map((comment) => (
                            <div key={comment.id} className="text-sm">
                              <p className="font-medium text-xs text-muted-foreground">{comment.author.name}</p>
                              <p>{comment.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="activity" className="mt-4">
            <div className="text-center py-8 text-muted-foreground">
              <ClipboardList className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>Activity log coming soon</p>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {breakdown.status === 'DRAFT' && (
            <Button onClick={() => console.log('Submit', breakdown.id)}>
              Submit for Review
            </Button>
          )}
          {breakdown.status === 'UNDER_REVIEW' && (
            <>
              <Button variant="success" onClick={() => console.log('Approve', breakdown.id)}>
                Approve
              </Button>
              <Button variant="outline" onClick={() => console.log('Request Changes', breakdown.id)}>
                Request Changes
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TimelineItem({
  icon: Icon,
  title,
  time,
  description,
}: {
  icon: any;
  title: string;
  time: Date;
  description: string;
}) {
  return (
    <div className="flex items-start space-x-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="flex-1">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="text-xs text-muted-foreground whitespace-nowrap">
        {formatDistanceToNow(new Date(time), { addSuffix: true })}
      </div>
    </div>
  );
}

function BreakdownItemCard({
  item,
  index,
  isExpanded,
  onToggle,
  onUpdateStatus,
  onAddUpdate,
}: {
  item: BreakdownItemWithUpdates;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  onUpdateStatus: (status: string) => void;
  onAddUpdate: () => void;
}) {
  const Icon = statusIcons[item.status] || ClipboardList;

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex items-start space-x-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
            <Icon className="h-4 w-4" style={{ color: getStatusColor(item.status).split(' ')[0].replace('text-', '') }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <p className="font-medium">{index + 1}. {item.title}</p>
              <Badge variant="outline" className={cn(getStatusColor(item.status))}>
                {item.status.replace('_', ' ')}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">{item.description || 'No description'}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
              <span>Est: {formatHours(item.estimatedHours)}</span>
              {item.actualHours && <span>Actual: {formatHours(item.actualHours)}</span>}
              {item.startedAt && <span>Started: {formatDistanceToNow(new Date(item.startedAt), { addSuffix: true })}</span>}
              {item.completedAt && <span>Completed: {formatDistanceToNow(new Date(item.completedAt), { addSuffix: true })}</span>}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onToggle} className="h-8 w-8">
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>

        {isExpanded && (
          <div className="mt-4 ml-11 border-l-2 pl-4 space-y-3">
            <div className="flex items-center gap-2">
              <Label htmlFor={`status-${item.id}`} className="text-sm">Status:</Label>
              <select
                id={`status-${item.id}`}
                value={item.status}
                onChange={(e) => onUpdateStatus(e.target.value)}
                className="flex h-8 w-40 items-center rounded-md border border-input bg-background px-2 py-1 text-sm"
              >
                <option value="NOT_STARTED">Not Started</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="BLOCKED">Blocked</option>
                <option value="COMPLETED">Completed</option>
                <option value="SKIPPED">Skipped</option>
              </select>
            </div>

            {item.updates.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">Updates</p>
                {item.updates.map((update) => (
                  <div key={update.id} className="text-sm p-2 bg-muted rounded">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{update.author.name}</span>
                      <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(update.createdAt), { addSuffix: true })}</span>
                    </div>
                    <p className="mt-1">{update.comment || 'No comment'}</p>
                    {update.hoursSpent && <p className="text-xs text-muted-foreground mt-1">Hours: {formatHours(update.hoursSpent)}</p>}
                  </div>
                ))}
              </div>
            )}

            <Button variant="outline" size="sm" onClick={onAddUpdate}>
              <Plus className="h-4 w-4 mr-1" />
              Add Update
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}