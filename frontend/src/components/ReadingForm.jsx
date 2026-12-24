import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SLOTS } from '@/utils/slots';
import { getLocalToday } from '@/utils/dates';
import { validateReadingForm } from '@/utils/validation';

export function ReadingForm({
  initialDate,
  initialSlot = 'morning_fasting',
  initialValue = '',
  submitLabel = 'Save reading',
  onSubmit,
  onCancel,
}) {
  const today = getLocalToday();
  const [date, setDate] = useState(initialDate || today);
  const [slot, setSlot] = useState(initialSlot || 'morning_fasting');
  const [value, setValue] = useState(initialValue === '' ? '' : String(initialValue));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialDate !== undefined) setDate(initialDate);
  }, [initialDate]);

  useEffect(() => {
    if (initialSlot !== undefined) setSlot(initialSlot);
  }, [initialSlot]);

  useEffect(() => {
    setValue(initialValue === '' || initialValue === undefined ? '' : String(initialValue));
  }, [initialValue]);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const clientErrors = validateReadingForm({ date, slot, value });
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        date,
        slot,
        value: Number(String(value).trim()),
      });
      if (!onCancel) {
        setValue('');
      }
    } catch (err) {
      setServerError(err?.message || 'Unable to save reading.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {serverError ? (
        <Alert variant="destructive">
          <AlertCircle />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup className="grid grid-cols-1 gap-4">
        <Field invalid={Boolean(errors.date)}>
          <FieldLabel htmlFor="reading-date">Date</FieldLabel>
          <Input
            id="reading-date"
            type="date"
            max={today}
            value={date}
            aria-invalid={Boolean(errors.date)}
            onChange={(e) => {
              setDate(e.target.value);
              setErrors((prev) => ({ ...prev, date: undefined }));
              setServerError('');
            }}
          />
          <FieldError>{errors.date}</FieldError>
        </Field>

        <Field invalid={Boolean(errors.slot)}>
          <FieldLabel htmlFor="reading-slot">Time slot</FieldLabel>
          <Select
            value={slot}
            onValueChange={(next) => {
              setSlot(next);
              setErrors((prev) => ({ ...prev, slot: undefined }));
              setServerError('');
            }}
          >
            <SelectTrigger id="reading-slot" aria-invalid={Boolean(errors.slot)}>
              <SelectValue placeholder="Choose a slot" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SLOTS.map((s) => (
                  <SelectItem key={s.key} value={s.key}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldError>{errors.slot}</FieldError>
        </Field>

        <Field invalid={Boolean(errors.value)}>
          <FieldLabel htmlFor="reading-value">Glucose value</FieldLabel>
          <div className="relative">
            <Input
              id="reading-value"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 118"
              value={value}
              aria-invalid={Boolean(errors.value)}
              className="pr-14 tabular-nums"
              onChange={(e) => {
                setValue(e.target.value);
                setErrors((prev) => ({ ...prev, value: undefined }));
                setServerError('');
              }}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-medium text-muted-foreground">
              mg/dl
            </span>
          </div>
          {errors.value ? (
            <FieldError>{errors.value}</FieldError>
          ) : null}
        </Field>
      </FieldGroup>

      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
}
