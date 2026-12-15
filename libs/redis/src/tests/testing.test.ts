import { describe, expect, it } from 'vitest';
import { createMemoryAuthStore } from '../testing';

describe('createMemoryAuthStore', () => {
  it('reads back what was set, and misses as null', async () => {
    const store = createMemoryAuthStore();
    await store.set('k', 'v');

    expect(await store.get('k')).toBe('v');
    expect(await store.get('absent')).toBeNull();
  });

  it('removes a key on delete and on getAndDelete, the latter returning it once', async () => {
    const store = createMemoryAuthStore();
    await store.set('a', '1');
    await store.set('b', '2');

    await store.delete('a');

    expect(await store.get('a')).toBeNull();
    expect(await store.getAndDelete('b')).toBe('2');
    expect(await store.getAndDelete('b')).toBeNull();
  });

  it('counts up from one', async () => {
    const store = createMemoryAuthStore();

    expect([await store.increment('n', 60), await store.increment('n', 60)]).toEqual([1, 2]);
  });
});
