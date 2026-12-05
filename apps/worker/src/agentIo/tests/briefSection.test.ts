import { describe, expect, it } from 'vitest';
import { briefSection } from '@worker/agentIo/briefSection';
import type { Brief } from '@worker/runs/brief';

describe('briefSection', () => {
  it('renders the Brief as a JSON block under its heading', () => {
    const brief = { language: 'en' } as unknown as Brief;
    expect(briefSection(brief)).toBe(
      `# Brief\n\n\`\`\`json\n${JSON.stringify(brief, null, 2)}\n\`\`\``,
    );
  });
});
