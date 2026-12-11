'use client';

import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export function AddResourceButton() {
  return (
    <Button onClick={() => (document.getElementById('resource-form-dialog') as HTMLDialogElement)?.showModal()}>
      <Plus className="mr-2 h-4 w-4" />
      Add Resource
    </Button>
  );
}
