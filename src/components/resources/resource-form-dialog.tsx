'use client';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage, useForm } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ResourceRole, WorkingDay, UserRole } from '@prisma/client';
import { UserRole } from 'next-auth';
import { getWorkingDaysOptions } from '@/lib/utils';
import { X } from 'lucide-react';

const workingDayOptions = [
  { value: 'MONDAY', label: 'Monday' },
  { value: 'TUESDAY', label: 'Tuesday' },
  { value: 'WEDNESDAY', label: 'Wednesday' },
  { value: 'THURSDAY', label: 'Thursday' },
  { value: 'FRIDAY', label: 'Friday' },
  { value: 'SATURDAY', label: 'Saturday' },
  { value: 'SUNDAY', label: 'Sunday' },
];

const roleOptions = [
  { value: 'FRONTEND', label: 'Frontend Engineer' },
  { value: 'BACKEND', label: 'Backend Engineer' },
  { value: 'FULLSTACK', label: 'Full Stack Engineer' },
  { value: 'DEVOPS', label: 'DevOps Engineer' },
  { value: 'QA', label: 'QA Engineer' },
  { value: 'MOBILE', label: 'Mobile Engineer' },
  { value: 'DATA', label: 'Data Engineer' },
  { value: 'TECH_LEAD', label: 'Tech Lead' },
  { value: 'ARCHITECT', label: 'Architect' },
];

const resourceSchema = z.object({
  userId: z.string().min(1, 'User is required'),
  employeeId: z.string().min(1, 'Employee ID is required'),
  role: z.nativeEnum(ResourceRole),
  teamId: z.string().optional(),
  dailyHours: z.coerce.number().min(1).max(24).default(8),
  workingDays: z.array(z.nativeEnum(WorkingDay)).min(1, 'Select at least one working day'),
});

type ResourceFormData = z.infer<typeof resourceSchema>;

interface ResourceFormDialogProps {
  defaultValues?: Partial<ResourceFormData>;
  onSuccess?: () => void;
}

export function ResourceFormDialog({ defaultValues, onSuccess }: ResourceFormDialogProps) {
  const form = useForm<ResourceFormData>({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      userId: '',
      employeeId: '',
      role: 'FULLSTACK',
      dailyHours: 8,
      workingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
      ...defaultValues,
    },
  });

  const onSubmit = async (data: ResourceFormData) => {
    try {
      const response = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create resource');
      }

      onSuccess?.();
      form.reset();
    } catch (error) {
      console.error('Failed to create resource:', error);
      // Show toast error
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" id="resource-form-dialog">
          Add Resource
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Add New Resource</DialogTitle>
          <DialogDescription>
            Create a new engineering resource with capacity settings
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="userId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a user" />
                      </SelectTrigger>
                      <SelectContent>
                        {/* Users would be fetched from API */}
                        <SelectItem value="" disabled>No users available</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Employee ID</FormLabel>
                  <FormControl>
                    <Input placeholder="EMP-001" {...field} />
                  </FormControl>
                  <FormDescription>Unique employee identifier</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <FormControl>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roleOptions.map((role) => (
                          <SelectItem key={role.value} value={role.value}>
                            {role.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dailyHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Daily Working Hours</FormLabel>
                  <FormControl>
                    <Input type="number" min="1" max="24" step="0.5" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="workingDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Working Days</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap gap-2">
                      {workingDayOptions.map((day) => (
                        <label key={day.value} className="flex items-center space-x-2 cursor-pointer">
                          <Checkbox
                            checked={field.value.includes(day.value as WorkingDay)}
                            onCheckedChange={(checked) => {
                              const current = field.value || [];
                              field.onChange(
                                checked
                                  ? [...current, day.value as WorkingDay]
                                  : current.filter((d) => d !== day.value)
                              );
                            }}
                          />
                          <span className="text-sm">{day.label}</span>
                        </label>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => form.reset()}>
                Cancel
              </Button>
              <Button type="submit">Create Resource</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}