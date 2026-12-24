import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  createReadingApi,
  deleteReadingApi,
  listReadingsApi,
  updateReadingApi,
} from '@/api/readings';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Empty } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ReadingForm } from '@/components/ReadingForm';
import { ReadingModal } from '@/components/ReadingModal';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { PaginationControls } from '@/components/PaginationControls';
import { GlucoseRangeBar } from '@/components/GlucoseRangeBar';
import { SLOTS, SLOT_MAP, getGlucoseStatus } from '@/utils/slots';
import { formatDisplayDate, getLocalToday } from '@/utils/dates';

export function ReadingsPage() {
  const today = getLocalToday();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [slot, setSlot] = useState('all');
  const [page, setPage] = useState(1);
  const [readings, setReadings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listReadingsApi({
        from: from || undefined,
        to: to || undefined,
        slot: slot === 'all' ? undefined : slot,
        page,
        limit: 5,
      });
      setReadings(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(err?.message || 'Unable to load readings.');
    } finally {
      setLoading(false);
    }
  }, [from, to, slot, page]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  function resetFilters() {
    setFrom('');
    setTo('');
    setSlot('all');
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Readings History
          </h1>
        </div>

        <Button onClick={() => setShowAdd(true)}>
          <Plus data-icon="inline-start" />
          Add reading
        </Button>
      </div>

      {/* Compact toolbar */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-from" className="text-xs font-medium text-muted-foreground">
                From date
              </Label>
              <Input
                id="filter-from"
                type="date"
                max={today}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-to" className="text-xs font-medium text-muted-foreground">
                To date
              </Label>
              <Input
                id="filter-to"
                type="date"
                max={today}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="filter-slot" className="text-xs font-medium text-muted-foreground">
                Time slot
              </Label>
              <Select
                value={slot}
                onValueChange={(val) => {
                  setSlot(val);
                  setPage(1);
                }}
              >
                <SelectTrigger id="filter-slot">
                  <SelectValue placeholder="All slots" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All slots</SelectItem>
                    {SLOTS.map((s) => (
                      <SelectItem key={s.key} value={s.key}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <Button type="button" variant="outline" onClick={resetFilters}>
              <RotateCcw data-icon="inline-start" />
              Reset filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          {loading ? (
            <div className="flex flex-col gap-2.5">
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
              <Skeleton className="h-11 w-full rounded-lg" />
            </div>
          ) : readings.length === 0 ? (
            <Empty
              icon={ClipboardList}
              title="No readings match"
              description="Try adjusting your date or slot filters, or record a new reading."
              action={
                <Button variant="outline" size="sm" onClick={() => setShowAdd(true)}>
                  Add reading
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Date</TableHead>
                    <TableHead>Time slot</TableHead>
                    <TableHead>Glucose</TableHead>
                    <TableHead className="hidden md:table-cell">Target Position</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {readings.map((reading) => {
                    const status = getGlucoseStatus(reading.value);
                    const dotColor = SLOT_MAP[reading.slot]?.color ?? '#0d9488';

                    return (
                      <TableRow key={reading.id}>
                        <TableCell className="font-medium text-foreground">
                          {formatDisplayDate(reading.date)}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="size-2 shrink-0 rounded-full"
                              style={{ backgroundColor: dotColor }}
                            />
                            {reading.slotLabel}
                          </span>
                        </TableCell>
                        <TableCell className="font-semibold text-foreground tabular-nums">
                          {reading.value}{' '}
                          <span className="text-xs font-normal text-muted-foreground">mg/dl</span>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <GlucoseRangeBar value={reading.value} className="w-28" />
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-0.5">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit reading ${reading.id}`}
                              onClick={() => setEditing(reading)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete reading ${reading.id}`}
                              onClick={() => setDeleting(reading)}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <div className="border-t pt-4">
                <PaginationControls meta={meta} onPageChange={setPage} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add reading</DialogTitle>
            <DialogDescription>Record a new blood glucose reading.</DialogDescription>
          </DialogHeader>
          <ReadingForm
            initialDate={today}
            submitLabel="Save reading"
            onSubmit={async (payload) => {
              await createReadingApi(payload);
              setShowAdd(false);
              setPage(1);
              await loadReadings();
            }}
            onCancel={() => setShowAdd(false)}
          />
        </DialogContent>
      </Dialog>

      <ReadingModal
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        reading={editing}
        onSave={async (id, payload) => {
          await updateReadingApi(id, payload);
          await loadReadings();
        }}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        reading={deleting}
        onConfirm={async (id) => {
          await deleteReadingApi(id);
          await loadReadings();
        }}
      />
    </div>
  );
}
