// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthBrandPanel } from '@/pages/LoginPage';

afterEach(cleanup);

describe('AuthBrandPanel', () => {
  it('does not render stray template text', () => {
    render(<AuthBrandPanel />);

    expect(screen.queryByText('`r`n')).toBeNull();
  });
});
