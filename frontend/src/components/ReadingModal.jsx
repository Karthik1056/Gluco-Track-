import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ReadingForm } from '@/components/ReadingForm';

export function ReadingModal({ open, onOpenChange, reading, onSave }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Edit reading</DialogTitle>
        </DialogHeader>
        {reading ? (
          <ReadingForm
            initialDate={reading.date}
            initialSlot={reading.slot}
            initialValue={reading.value}
            submitLabel="Update reading"
            onSubmit={async (payload) => {
              await onSave(reading.id, payload);
              onOpenChange(false);
            }}
            onCancel={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
