import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { formatDisplayDate } from '@/utils/dates';

export function DeleteConfirmDialog({ open, onOpenChange, reading, onConfirm }) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!reading) return;
    setDeleting(true);
    try {
      await onConfirm(reading.id);
      onOpenChange(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete reading?</DialogTitle>
          <DialogDescription>
            {reading
              ? `Remove your ${reading.slotLabel} reading (${reading.value} mg/dl) from ${formatDisplayDate(reading.date)}? This cannot be undone.`
              : 'This action cannot be undone.'}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
