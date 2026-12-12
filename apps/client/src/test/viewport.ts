import { afterAll, beforeAll, vi } from 'vitest';

/** jsdom has no media queries; `desktop` is what every query answers, so `useResponsiveLayout` picks a layout. */
export const stubViewport = (desktop = true) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: desktop,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );

const LAYOUT_SIZES = { clientHeight: 600, clientWidth: 900, offsetHeight: 40 } as const;

/** jsdom lays nothing out, so a virtualizer would see a zero-height scroller and render no rows. */
export const stubLayoutSizes = () => {
  beforeAll(() => {
    for (const [name, value] of Object.entries(LAYOUT_SIZES)) {
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, value });
    }
  });

  afterAll(() => {
    for (const name of Object.keys(LAYOUT_SIZES)) {
      Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  });
};
