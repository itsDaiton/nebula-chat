import { EFFORT_LEVELS, resolveParameters } from '@nebula-chat/contracts';
import type { ModelParameters } from '@nebula-chat/contracts';
import type { Model } from '@/libs/api/generated/model/model';
import type { EffortScale } from '@/shared/types/types';

/** The effort levels a Model offers this User; null for a Model that takes none. */
export const effortScale = (model: Model, isMetered: boolean): EffortScale | null => {
  // Whether the Model may be called at all is `useModelBlock`'s to say, and refuses every Parameter alike.
  const callable = { ...model, retired: false, premium: false };
  const resolve = (parameters: ModelParameters) =>
    resolveParameters(callable, parameters, { metered: isMetered });

  const declared = model.parameters.effort;
  const unset = resolve({});
  const defaultLevel = unset.ok ? unset.parameters.effort : undefined;
  if (!declared || !defaultLevel) return null;

  const levels = EFFORT_LEVELS.filter((level) => declared.levels.includes(level));
  return {
    levels,
    openLevels: levels.filter((effort) => resolve({ effort }).ok),
    defaultLevel,
  };
};
