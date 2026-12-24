import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

function FieldGroup({ className, ...props }) {
  return <div className={cn('flex flex-col gap-4', className)} {...props} />;
}

function Field({ className, invalid, disabled, ...props }) {
  return (
    <div
      data-invalid={invalid ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      className={cn('flex flex-col gap-1.5', className)}
      {...props}
    />
  );
}

function FieldLabel({ className, ...props }) {
  return <Label className={cn('text-sm font-medium text-foreground', className)} {...props} />;
}

function FieldDescription({ className, ...props }) {
  return <p className={cn('text-xs text-muted-foreground', className)} {...props} />;
}

function FieldError({ className, children, ...props }) {
  if (!children) return null;
  return (
    <p role="alert" className={cn('text-xs font-medium text-destructive', className)} {...props}>
      {children}
    </p>
  );
}

export { FieldGroup, Field, FieldLabel, FieldDescription, FieldError };
