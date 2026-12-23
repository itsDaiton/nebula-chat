import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { getModel, RUN_PROVIDERS } from '@nebula-chat/contracts';
import { loadPrompts } from '@worker/llm/prompts';
import { AGENTS, DELEGATES } from '@worker/runs/agentCatalog';
import type * as CatalogModule from '@worker/runs/agentCatalog';
import { agentHash } from '@worker/runs/agentHash';

const AGENT_DIR = resolve(__dirname, '../../agents');
const FILES = ['language', 'session', 'orchestrator', 'output', 'analyst', 'critic', 'researcher'];
// Fixtures the tests corrupt on purpose (unknown keys, deletes), so no schema type fits.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ShippedFiles = Record<string, any>;

const prompts = loadPrompts();

const shippedFiles = (): ShippedFiles =>
  Object.fromEntries(
    FILES.map((file) => [
      file,
      JSON.parse(readFileSync(resolve(AGENT_DIR, `${file}.json`), 'utf8')),
    ]),
  );

describe('the shipped Agent catalog', () => {
  it('lists exactly the providers the Run Agents call', () => {
    const used = [...Object.values(AGENTS), ...DELEGATES].map(
      ({ model }) => getModel(model).provider,
    );

    expect([...new Set(used)].sort()).toEqual([...RUN_PROVIDERS].sort());
  });
});

const definitionOf = (file: string) => {
  const { version, hash, ...definition } = shippedFiles()[file];

  return { version, hash, definition };
};

describe('the stamp of each Agent file', () => {
  it.each(FILES)(
    'records a hash of %s and its prompt, so an edit without a re-stamp fails here',
    (file) => {
      const { version, hash, definition } = definitionOf(file);

      expect(version).toMatch(/^\d{4}-\d{2}-\d{2}-[0-9a-f-]{36}$/);
      expect(agentHash(definition, prompts[definition.prompt as keyof typeof prompts])).toBe(hash);
    },
  );
});

describe('loading the Agent catalog', () => {
  const loadWithAnalyst = (edit: Record<string, unknown>) => {
    vi.resetModules();
    vi.doMock('@worker/agents/analyst.json', () => ({
      default: { ...shippedFiles().analyst, ...edit },
    }));
    return vi.importActual<typeof CatalogModule>('@worker/runs/agentCatalog');
  };

  it('fails to load with a Model that is not in the catalog', async () => {
    await expect(loadWithAnalyst({ model: 'gpt-nope' })).rejects.toThrow(/analyst\.json/);
  });

  it('fails to load with a Retired model', async () => {
    await expect(loadWithAnalyst({ model: 'gpt-5' })).rejects.toThrow(
      /analyst\.json[\s\S]*Retired/,
    );
  });

  it('fails to load with a name that does not match its file', async () => {
    await expect(loadWithAnalyst({ name: 'critic' })).rejects.toThrow(/does not match/);
  });

  it('fails to load with a temperature out of range', async () => {
    await expect(loadWithAnalyst({ parameters: { temperature: 2.1 } })).rejects.toThrow(
      /analyst\.json/,
    );
  });

  it('fails to load with a Parameter its Model does not declare', async () => {
    await expect(
      loadWithAnalyst({ model: 'claude-haiku-5-5', parameters: { temperature: 0.3 } }),
    ).rejects.toThrow(/analyst\.json[\s\S]*claude-haiku-5-5 refuses temperature: undeclared/);
  });

  it('fails to load with a Parameter Nebula does not have', async () => {
    await expect(loadWithAnalyst({ parameters: { topP: 0.5 } })).rejects.toThrow(
      /analyst\.json[\s\S]*topP/,
    );
  });

  const analystOf = async (edit: Record<string, unknown>) =>
    (await loadWithAnalyst(edit)).DELEGATES.find(({ name }) => name === 'analyst');

  it('loads an effort its Model takes, with the temperature that effort allows', async () => {
    const parameters = { effort: 'none', temperature: 0.3 };

    expect((await analystOf({ model: 'gpt-6-luna', parameters }))?.parameters).toEqual({
      effort: 'none',
      temperature: 0.3,
      maxOutput: 128_000,
    });
  });

  it('fails to load with an effort its Model does not take', async () => {
    await expect(
      loadWithAnalyst({ model: 'gpt-6.2-sol', parameters: { effort: 'none' } }),
    ).rejects.toThrow(/analyst\.json[\s\S]*gpt-6\.2-sol refuses effort: outOfRange/);
  });

  it('fills what the Agent leaves unset with the Model’s defaults', async () => {
    expect((await analystOf({ model: 'gpt-6-luna', parameters: {} }))?.parameters).toEqual({
      effort: 'medium',
      maxOutput: 128_000,
    });
  });
});
