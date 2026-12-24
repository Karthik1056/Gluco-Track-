// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReadingForm } from '@/components/ReadingForm';

afterEach(cleanup);

describe('ReadingForm', () => {
  it('shows a clear error when glucose value is missing', () => {
    render(<ReadingForm initialDate="2026-12-24" onSubmit={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));

    expect(screen.getByText('Please enter a glucose value.')).toBeTruthy();
  });

  it('submits a valid whole-number reading as a number', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ReadingForm initialDate="2026-12-24" onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Glucose value'), { target: { value: '118' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({
      date: '2026-12-24',
      slot: 'morning_fasting',
      value: 118,
    }));
  });

  it('rejects decimal glucose values with the range message', () => {
    render(<ReadingForm initialDate="2026-12-24" onSubmit={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Glucose value'), { target: { value: '118.5' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save reading' }));

    expect(screen.getByText('Value must be between 40 and 600 mg/dl.')).toBeTruthy();
  });
});
