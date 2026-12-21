import { describe, expect, it } from 'vitest';
import { resolveParameters } from '../resolveParameters';
import type { ParameterizedModel } from '../resolveParameters';

const VERIFIED = { metered: false };
const METERED = { metered: true };

const aModel = (overrides: Partial<ParameterizedModel> = {}): ParameterizedModel => ({
  maxOutput: 1_000,
  retired: false,
  premium: false,
  parameters: {
    effort: { levels: ['none', 'low', 'medium', 'high', 'max'], default: 'medium' },
    temperature: { min: 0, max: 2, onlyAtEffort: ['none'] },
  },
  ...overrides,
});

const highByDefault = aModel({
  parameters: { effort: { levels: ['low', 'medium', 'high'], default: 'high' } },
});
const withoutMedium = aModel({
  parameters: { effort: { levels: ['minimal', 'low', 'high'], default: 'high' } },
});
const withoutReasoning = aModel({ parameters: { temperature: { min: 0, max: 1 } } });

describe('resolveParameters', () => {
  it.each([
    [
      'fills unset effort and max output with the defaults',
      aModel(),
      {},
      VERIFIED,
      { effort: 'medium', maxOutput: 1_000 },
    ],
    [
      'gives a Model without reasoning no effort',
      withoutReasoning,
      {},
      VERIFIED,
      { maxOutput: 1_000 },
    ],
    [
      'keeps what was asked',
      aModel(),
      { effort: 'none', temperature: 0, maxOutput: 1 },
      VERIFIED,
      { effort: 'none', temperature: 0, maxOutput: 1 },
    ],
    [
      'takes the ends of a range',
      withoutReasoning,
      { temperature: 1, maxOutput: 1_000 },
      VERIFIED,
      { temperature: 1, maxOutput: 1_000 },
    ],
    [
      'leaves a default above the cap alone for a User who is not Metered',
      highByDefault,
      {},
      VERIFIED,
      { effort: 'high', maxOutput: 1_000 },
    ],
    [
      'caps an unset effort at medium for a Metered user',
      highByDefault,
      {},
      METERED,
      { effort: 'medium', maxOutput: 1_000 },
    ],
    [
      'caps an unset effort at the highest level below medium when the Model has no medium',
      withoutMedium,
      {},
      METERED,
      { effort: 'low', maxOutput: 1_000 },
    ],
    [
      'lets a Metered user ask for medium',
      highByDefault,
      { effort: 'medium' },
      METERED,
      { effort: 'medium', maxOutput: 1_000 },
    ],
    [
      'opens a Premium model to a User who is not Metered',
      aModel({ premium: true }),
      {},
      VERIFIED,
      { effort: 'medium', maxOutput: 1_000 },
    ],
  ] as const)('%s', (_case, model, requested, user, parameters) => {
    expect(resolveParameters(model, requested, user)).toEqual({ ok: true, parameters });
  });

  it.each([
    [
      'effort on a Model without reasoning',
      withoutReasoning,
      { effort: 'low' },
      VERIFIED,
      { reason: 'undeclared', parameter: 'effort' },
    ],
    [
      'temperature on a Model that fixes it',
      highByDefault,
      { temperature: 1 },
      VERIFIED,
      { reason: 'undeclared', parameter: 'temperature' },
    ],
    [
      'an effort level the Model does not have',
      aModel(),
      { effort: 'xhigh' },
      VERIFIED,
      { reason: 'outOfRange', parameter: 'effort' },
    ],
    [
      'a temperature above the range',
      withoutReasoning,
      { temperature: 1.1 },
      VERIFIED,
      { reason: 'outOfRange', parameter: 'temperature' },
    ],
    [
      'a temperature below the range',
      withoutReasoning,
      { temperature: -0.1 },
      VERIFIED,
      { reason: 'outOfRange', parameter: 'temperature' },
    ],
    [
      'a max output above the Model’s own',
      aModel(),
      { maxOutput: 1_001 },
      VERIFIED,
      { reason: 'outOfRange', parameter: 'maxOutput' },
    ],
    [
      'a max output of nothing',
      aModel(),
      { maxOutput: 0 },
      VERIFIED,
      { reason: 'outOfRange', parameter: 'maxOutput' },
    ],
    [
      'a temperature at an effort that does not take one',
      aModel(),
      { effort: 'high', temperature: 1 },
      VERIFIED,
      { reason: 'needsOtherEffort', parameter: 'temperature' },
    ],
    [
      'a temperature when the default effort does not take one',
      aModel(),
      { temperature: 1 },
      VERIFIED,
      { reason: 'needsOtherEffort', parameter: 'temperature' },
    ],
    [
      'an explicit effort above the cap from a Metered user',
      aModel(),
      { effort: 'high' },
      METERED,
      { reason: 'aboveMeteredCap', parameter: 'effort' },
    ],
    ['any call to a Retired model', aModel({ retired: true }), {}, VERIFIED, { reason: 'retired' }],
    [
      'a Premium model for a Metered user',
      aModel({ premium: true }),
      {},
      METERED,
      { reason: 'premium' },
    ],
  ] as const)('refuses %s', (_case, model, requested, user, refusal) => {
    expect(resolveParameters(model, requested, user)).toEqual({ ok: false, refusal });
  });
});
