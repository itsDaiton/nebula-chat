import { readFileSync, writeFileSync } from 'node:fs';

type Model = {
  id: string;
  label: string;
  provider: string;
  contextWindow: number;
  maxOutput: number;
  parameters: {
    effort?: { levels: string[]; default: string };
    temperature?: { min: number; max: number; onlyAtEffort?: string[] };
  };
  tokenizer: string;
  prices: { input: number; cachedInput: number; output: number };
  retired?: boolean;
  premium?: boolean;
};

type Agent = {
  name: string;
  kind: string;
  label: string;
  description?: string;
  model: string;
  prompt: string;
  tools: string[];
  parameters: { effort?: string; temperature?: number; maxOutput?: number };
};

const count = (value: number): string => value.toLocaleString('en-US');

const usd = (value: number): string => `$${value.toFixed(Number.isInteger(value * 100) ? 2 : 3)}`;

const effortOf = ({ effort }: Model['parameters']): string =>
  effort?.levels.map((level) => (level === effort.default ? `**${level}**` : level)).join(', ') ??
  '–';

const temperatureOf = ({ temperature }: Model['parameters']): string => {
  if (!temperature) return 'fixed';
  const only = temperature.onlyAtEffort?.map((level) => `\`${level}\``).join(', ');
  return `${temperature.min}–${temperature.max}${only ? ` at ${only}` : ''}`;
};

const row = (cells: string[]): string => `| ${cells.join(' | ')} |`;

const table = (header: string[], rows: string[][]): string =>
  [row(header), row(header.map(() => '---')), ...rows.map(row)].join('\n');

const MODEL_HEADER = [
  'Model',
  'Id',
  'Provider',
  'Context window',
  'Max output',
  'Effort',
  'Temperature',
  'Tokenizer',
  'Input',
  'Cached input',
  'Output',
  'Retired',
  'Premium',
];

export const modelTable = (models: Model[]): string =>
  table(
    MODEL_HEADER,
    models.map((model) => [
      model.label,
      `\`${model.id}\``,
      model.provider,
      count(model.contextWindow),
      count(model.maxOutput),
      effortOf(model.parameters),
      temperatureOf(model.parameters),
      model.tokenizer.replace('_base', ''),
      usd(model.prices.input),
      usd(model.prices.cachedInput),
      usd(model.prices.output),
      model.retired ? 'yes' : '',
      model.premium ? 'yes' : '',
    ]),
  );

const AGENT_HEADER = [
  'Agent',
  'Kind',
  'Label',
  'Model',
  'Prompt',
  'Tools',
  'Effort',
  'Temperature',
  'Max output',
];

export const agentTable = (agents: Agent[]): string => {
  const rows = agents.map(({ name, kind, label, model, prompt, tools, parameters }) => [
    `\`${name}\``,
    kind,
    label,
    `\`${model}\``,
    `\`${prompt}.md\``,
    tools.map((tool) => `\`${tool}\``).join(', ') || 'none',
    parameters.effort ?? '–',
    String(parameters.temperature ?? 'default'),
    parameters.maxOutput === undefined ? 'default' : count(parameters.maxOutput),
  ]);
  const delegates = agents.flatMap(({ name, description }) =>
    description ? [`- \`${name}\`: ${description}`] : [],
  );
  return [
    table(AGENT_HEADER, rows),
    'What the Orchestrator sees of each delegate:',
    delegates.join('\n'),
  ].join('\n\n');
};

const START = '<!-- catalog:start -->';
const END = '<!-- catalog:end -->';

// Prettier pads the tables afterwards, so padding never counts as a change.
const collapsed = (text: string): string =>
  text.replaceAll(/-{3,}/g, '---').replaceAll(/[ \t]+/g, ' ');

/** Rewrites the page's marked block; false when it already says this. */
export const writePage = (path: string, content: string): boolean => {
  const page = readFileSync(path, 'utf8');
  const start = page.indexOf(START);
  const end = page.indexOf(END);
  if (start === -1 || end === -1) throw new Error(`${path} has no ${START} block`);
  const next = `${page.slice(0, start)}${START}\n\n${content}\n\n${page.slice(end)}`;
  if (collapsed(next) === collapsed(page)) return false;
  writeFileSync(path, next);
  return true;
};
