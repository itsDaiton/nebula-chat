import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useFieldIds } from '@/shared/hooks/useFieldIds';

describe('useFieldIds', () => {
  it('points the field at its error only while it has one', () => {
    const { result, rerender } = renderHook(({ hasError }) => useFieldIds(hasError), {
      initialProps: { hasError: false },
    });

    expect(result.current.fieldProps['aria-invalid']).toBe(false);
    expect(result.current.fieldProps['aria-errormessage']).toBeUndefined();

    rerender({ hasError: true });

    expect(result.current.fieldProps['aria-invalid']).toBe(true);
    expect(result.current.fieldProps['aria-errormessage']).toBe(result.current.errorId);
  });

  it('gives each mounted instance its own ids', () => {
    const first = renderHook(() => useFieldIds(false));
    const second = renderHook(() => useFieldIds(false));

    expect(first.result.current.id).not.toBe(second.result.current.id);
  });
});
