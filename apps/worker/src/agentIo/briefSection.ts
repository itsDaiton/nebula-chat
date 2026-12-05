import type { Brief } from '@worker/runs/brief';

// The Brief goes down as the JSON the Intake Agents produced, not a prose rendering of it.
export const briefSection = (brief: Brief): string =>
  `# Brief\n\n\`\`\`json\n${JSON.stringify(brief, null, 2)}\n\`\`\``;
