import { describe, expect, it } from 'vitest';
import { onlyRow } from '../onlyRow.js';

describe('onlyRow', () => {
  it('gives the row, and refuses to pass off a missing one as present', () => {
    expect(onlyRow([{ id: 'a' }])).toEqual({ id: 'a' });
    expect(() => onlyRow([])).toThrow('Expected the statement to return a row');
  });
});
