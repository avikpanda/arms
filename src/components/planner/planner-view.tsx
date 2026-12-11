'use client';

import { useState, useMemo, useCallback } from 'react';
import { ResourceWithCapacity, AllocationWithDetails } from '@/types';
import { JiraIssue } from '@prisma/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn, format, getWeekRange, addDays, addWeeks, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, formatHours } from '@/lib/utils';
import { MoreHorizontal, Plus, ChevronLeft, ChevronRight, Calendar, AlertTriangle, Users } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AllocationUnit } from '@prisma/client';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const allocationSchema = z.object({
  resourceId: z.string().min(1, 'Resource is required'),
  issueId: z.string().min(1, 'Issue is required'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  allocatedHours: z.coerce.number().min(0.25).max(500),
  unit: z.nativeEnum(AllocationUnit).default(AllocationUnit.HOURS),
  isFixed: z.boolean().default(false),
});

type AllocationFormData = z.infer<typeof allocationSchema>;

interface PlannerViewProps {
  resources: ResourceWithCapacity[];
  allocations: AllocationWithDetails[];
  issues: JiraIssue[];
}

const WEEK_COUNT = 12;
const CELL_WIDTH = 120;
const ROW_HEIGHT = 52;
const HEADER_HEIGHT = 60;

export function PlannerView({ resources, allocations, issues }: PlannerViewProps) {
  const [currentWeekStart, setCurrentWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [selectedAllocation, setSelectedAllocation] = useState<AllocationWithDetails | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [dragOverCell, setDragOverCell] = useState<{ resourceId: string; date: Date } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const weekDates = useMemo(() => {
    const dates: Date[] = [];
    let current = currentWeekStart;
    for (let i = 0; i < WEEK_COUNT; i++) {
      dates.push(current);
      current = addWeeks(current, 1);
    }
    return dates;
  }, [currentWeekStart]);

  const resourceRows = useMemo(() => {
    return resources.map((resource) => ({
      resource,
      allocations: allocations.filter((a) => a.resourceId === resource.id),
      capacity: resource.capacity || resource.dailyHours * resource.workingDays.length,
    }));
  }, [resources, allocations]);

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    // Handle allocation drag/drop
    console.log('Drag ended', activeId, overId);
  }, []);

  const navigateWeek = (direction: number) => {
    setCurrentWeekStart((prev) => addWeeks(prev, direction));
  };

  const goToToday = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
  };

  const formatWeekLabel = (date: Date) => {
    const { start, end } = getWeekRange(date);
    return `${format(start, 'MMM d')} - ${format(end, 'MMM d')}`;
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={resources.map(r => r.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigateWeek(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={goToToday}>
                <Calendar className="h-4 w-4 mr-1" />
                This Week
              </Button>
              <Button variant="outline" size="sm" onClick={() => navigateWeek(1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>{formatWeekLabel(currentWeekStart)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Allocate
              </Button>
            </div>
          </div>

          {/* Timeline Header */}
          <div className="relative overflow-hidden rounded-lg border">
            <div className="sticky top-0 z-10 bg-background border-b">
              <div className="flex">
                {/* Resource Column Header */}
                <div className="w-48 flex-shrink-0 px-3 py-2 border-r bg-muted/50 font-medium text-sm">
                  Resources
                </div>
                {/* Week Headers */}
                <div className="flex overflow-x-auto" style={{ minWidth: `${WEEK_COUNT * CELL_WIDTH}px` }}>
                  {weekDates.map((weekStart, index) => {
                    const { start, end } = getWeekRange(weekStart);
                    const isCurrentWeek = isSameDay(weekStart, startOfWeek(new Date(), { weekStartsOn: 1 }));
                    return (
                      <div
                        key={index}
                        className={cn(
                          'w-[120px] flex-shrink-0 px-2 py-2 border-r text-center text-xs font-medium',
                          isCurrentWeek && 'bg-primary/10 text-primary'
                        )}
                        style={{ width: CELL_WIDTH }}
                      >
                        <div className="text-xs text-muted-foreground">{format(start, 'MMM d')}</div>
                        <div className="text-xs text-muted-foreground">- {format(end, 'MMM d')}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Timeline Rows */}
            <ScrollArea className="h-[calc(100vh-400px)] min-h-[400px]" type="always">
              <div className="relative" style={{ minWidth: `${48 + WEEK_COUNT * CELL_WIDTH}px` }}>
                {resourceRows.map((row, rowIndex) => (
                  <ResourceTimelineRow
                    key={row.resource.id}
                    row={row}
                    weekDates={weekDates}
                    rowIndex={rowIndex}
                    selectedAllocation={selectedAllocation}
                    onSelectAllocation={setSelectedAllocation}
                    dragOverCell={dragOverCell}
                    setDragOverCell={setDragOverCell}
                  />
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Allocation Dialog */}
        <AllocationDialog
          open={isCreating || !!selectedAllocation}
          onClose={() => { setIsCreating(false); setSelectedAllocation(null); }}
          initialData={selectedAllocation ? {
            resourceId: selectedAllocation.resourceId,
            issueId: selectedAllocation.issueId,
            startDate: selectedAllocation.startDate,
            endDate: selectedAllocation.endDate,
            allocatedHours: selectedAllocation.allocatedHours,
            unit: selectedAllocation.unit,
            isFixed: selectedAllocation.isFixed,
          } : undefined}
          resources={resources}
          issues={issues}
          onSubmit={async (data) => {
            console.log('Submit allocation', data);
            setIsCreating(false);
            setSelectedAllocation(null);
          }}
        />
      </SortableContext>
    </DndContext>
  );
}

function ResourceTimelineRow({
  row,
  weekDates,
  rowIndex,
  selectedAllocation,
  onSelectAllocation,
  dragOverCell,
  setDragOverCell,
}: {
  row: { resource: ResourceWithCapacity; allocations: AllocationWithDetails[]; capacity: number };
  weekDates: Date[];
  rowIndex: number;
  selectedAllocation: AllocationWithDetails | null;
  onSelectAllocation: (a: AllocationWithDetails | null) => void;
  dragOverCell: { resourceId: string; date: Date } | null;
  setDragOverCell: (cell: { resourceId: string; date: Date } | null) => void;
}) {
  const { resource, allocations, capacity } = row;
  const isSelected = selectedAllocation?.resourceId === resource.id;
  const isDragOver = dragOverCell?.resourceId === resource.id;

  return (
    <div
      className={cn(
        'relative border-b transition-colors',
        isSelected && 'bg-primary/5',
        isDragOver && 'bg-primary/10 ring-2 ring-primary ring-inset'
      )}
      style={{ height: ROW_HEIGHT }}
      onDragOver={(e) => {
        e.preventDefault();
        // Set drag over cell based on mouse position
      }}
      onDragLeave={() => setDragOverCell(null)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOverCell(null);
      }}
    >
      {/* Resource Info Column */}
      <div className="absolute left-0 top-0 bottom-0 w-48 flex-shrink-0 px-3 py-2 border-r bg-background/80 backdrop-blur-sm z-10">
        <div className="flex items-center space-x-2 h-full">
          <Avatar className="h-8 w-8">
            <AvatarImage src={resource.user.avatarUrl || undefined} alt={resource.user.name || ''} />
            <AvatarFallback name={resource.user.name || resource.user.email} />
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{resource.user.name || 'Unnamed'}</p>
            <p className="text-xs text-muted-foreground truncate">{resource.user.email}</p>
            <div className="flex items-center gap-2 mt-1 text-xs">
              <Badge variant="secondary" className="text-[10px]">{resource.role}</Badge>
              {resource.team && <Badge variant="outline" className="text-[10px]">{resource.team.name}</Badge>}
            </div>
          </div>
        </div>
      </div>

      {/* Timeline Cells */}
      <div className="ml-48 flex overflow-x-auto" style={{ minWidth: `${weekDates.length * CELL_WIDTH}px` }}>
        {weekDates.map((weekStart, weekIndex) => {
          const { start: weekStartDate, end: weekEndDate } = getWeekRange(weekStart);
          const weekAllocations = allocations.filter((a) =>
            a.startDate <= weekEndDate && a.endDate >= weekStartDate
          );

          return (
            <div
              key={weekIndex}
              className={cn(
                'relative w-[120px] flex-shrink-0 border-r p-1',
                'flex flex-col'
              )}
              style={{ width: CELL_WIDTH }}
            >
              {/* Capacity indicator */}
              <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                <span>Cap: {formatHours(capacity / weekDates.length)}</span>
                <span>Alloc: {formatHours(
                  weekAllocations.reduce((sum, a) => sum + a.allocatedHours / allocations.length, 0)
                )}</span>
              </div>

              {/* Allocation Bars */}
              <div className="flex-1 relative space-y-1">
                {weekAllocations.map((allocation, allocIndex) => (
                  <AllocationBar
                    key={`${allocation.id}-${weekIndex}`}
                    allocation={allocation}
                    weekStart={weekStartDate}
                    weekEnd={weekEndDate}
                    isSelected={selectedAllocation?.id === allocation.id}
                    onClick={() => onSelectAllocation(allocation)}
                  />
                ))}
                {/* Drop zone */}
                <div
                  className={cn(
                    'h-8 border-2 border-dashed rounded',
                    isDragOver && 'border-primary bg-primary/5'
                  )}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AllocationBar({
  allocation,
  weekStart,
  weekEnd,
  isSelected,
  onClick,
}: {
  allocation: AllocationWithDetails;
  weekStart: Date;
  weekEnd: Date;
  isSelected: boolean;
  onClick: () => void;
}) {
  const typeColors: Record<string, string> = {
    Story: 'bg-blue-500',
    Task: 'bg-green-500',
    Bug: 'bg-red-500',
    Epic: 'bg-purple-500',
  };

  const color = typeColors[allocation.issue.issueType] || 'bg-gray-500';

  return (
    <div
      className={cn(
        'absolute left-1 right-1 h-7 rounded cursor-pointer transition-all',
        'hover:shadow-md hover:z-10',
        isSelected && 'ring-2 ring-primary ring-offset-1',
        color
      )}
      onClick={onClick}
      title={`${allocation.issue.jiraId}: ${allocation.issue.title}`}
    >
      <div className="p-1 text-white text-xs truncate font-medium">
        {allocation.issue.jiraId}
      </div>
    </div>
  );
}

function AllocationDialog({
  open,
  onClose,
  initialData,
  resources,
  issues,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  initialData?: Partial<AllocationFormData>;
  resources: ResourceWithCapacity[];
  issues: JiraIssue[];
  onSubmit: (data: AllocationFormData) => Promise<void>;
}) {
  const form = useForm<AllocationFormData>({
    resolver: zodResolver(allocationSchema),
    defaultValues: {
      resourceId: '',
      issueId: '',
      startDate: new Date(),
      endDate: addWeeks(new Date(), 1),
      allocatedHours: 8,
      unit: AllocationUnit.HOURS,
      isFixed: false,
      ...initialData,
    },
  });

  const handleSubmit = async (data: AllocationFormData) => {
    await onSubmit(data);
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Allocation' : 'Create Allocation'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="resourceId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value as string)}
                    defaultValue={field.value}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select resource" />
                    </SelectTrigger>
                    <SelectContent>
                      {resources.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.user.name} ({r.role})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="issueId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value as string)}
                    defaultValue={field.value}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select issue" />
                    </SelectTrigger>
                    <SelectContent>
                      {issues.map((i) => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.jiraId}: {i.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        value={field.value ? format(field.value as Date, 'yyyy-MM-dd') : ''}
                        onChange={(e) => (field as any).onChange(e.target.value)}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <Input
                        type="date"
                        value={field.value ? format(field.value as Date, 'yyyy-MM-dd') : ''}
                        onChange={(e) => (field as any).onChange(e.target.value)}
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="allocatedHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allocated Hours</FormLabel>
                  <FormControl>
                    <Input type="number" min="0.25" max="500" step="0.25" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="unit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Unit</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={AllocationUnit.HOURS}>Hours</SelectItem>
                        <SelectItem value={AllocationUnit.DAYS}>Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isFixed"
              render={({ field }) => (
                <FormItem className="flex items-center space-x-2">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                  </FormControl>
                  <FormLabel>Fixed allocation (cannot be auto-moved)</FormLabel>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">{initialData ? 'Update' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}