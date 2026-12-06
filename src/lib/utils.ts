import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, addDays, addWeeks, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';

export { format, addDays, addWeeks, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay };

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatHours(hours: number): string {
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function formatDays(days: number): string {
  if (days < 1) {
    return `${Math.round(days * 8)}h`;
  }
  const d = Math.floor(days);
  const h = Math.round((days - d) * 8);
  return h > 0 ? `${d}d ${h}h` : `${d}d`;
}

export function calculateCapacity(
  dailyHours: number,
  workingDays: number,
  holidays: number,
  leaveHours: number,
  bufferHours: number
): number {
  const totalWorkingHours = dailyHours * workingDays;
  return Math.max(0, totalWorkingHours - holidays * dailyHours - leaveHours - bufferHours);
}

export function getWorkingDaysInRange(
  startDate: Date,
  endDate: Date,
  workingDays: number[] // 0=Sun, 1=Mon, etc.
): number {
  let count = 0;
  const current = new Date(startDate);
  while (current <= endDate) {
    if (workingDays.includes(current.getDay())) count++;
    current.setDate(current.getDate() + 1);
  }
  return count;
}

export function getWeekRange(date: Date): { start: Date; end: Date } {
  const d = new Date(date);
  const day = d.getDay();
  const start = new Date(d);
  start.setDate(d.getDate() - day); // Sunday
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

export function getMonthRange(date: Date): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export function generateTimeSlots(
  startDate: Date,
  endDate: Date,
  intervalMinutes: number = 60
): Date[] {
  const slots: Date[] = [];
  const current = new Date(startDate);
  current.setMinutes(0, 0, 0);
  while (current <= endDate) {
    slots.push(new Date(current));
    current.setMinutes(current.getMinutes() + intervalMinutes);
  }
  return slots;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return text.slice(0, length).trim() + '...';
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function isOverallocated(allocated: number, capacity: number): boolean {
  return allocated > capacity;
}

export function getUtilizationPercentage(allocated: number, capacity: number): number {
  if (capacity === 0) return 0;
  return Math.min(100, Math.round((allocated / capacity) * 100));
}

export function getRiskColor(severity: string): string {
  switch (severity) {
    case 'CRITICAL': return 'text-red-600 bg-red-50 border-red-200';
    case 'HIGH': return 'text-orange-600 bg-orange-50 border-orange-200';
    case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'LOW': return 'text-blue-600 bg-blue-50 border-blue-200';
    default: return 'text-gray-600 bg-gray-50 border-gray-200';
  }
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    DRAFT: 'text-gray-600 bg-gray-100',
    SUBMITTED: 'text-blue-600 bg-blue-50',
    UNDER_REVIEW: 'text-purple-600 bg-purple-50',
    CHANGES_REQUESTED: 'text-orange-600 bg-orange-50',
    APPROVED: 'text-green-600 bg-green-50',
    REJECTED: 'text-red-600 bg-red-50',
    NOT_STARTED: 'text-gray-600 bg-gray-100',
    IN_PROGRESS: 'text-blue-600 bg-blue-50',
    BLOCKED: 'text-red-600 bg-red-50',
    COMPLETED: 'text-green-600 bg-green-50',
    SKIPPED: 'text-gray-400 bg-gray-100',
    PENDING: 'text-yellow-600 bg-yellow-50',
    APPROVED_LEAVE: 'text-green-600 bg-green-50',
    REJECTED_LEAVE: 'text-red-600 bg-red-50',
    CANCELLED: 'text-gray-600 bg-gray-100',
  };
  return colors[status] || 'text-gray-600 bg-gray-100';
}