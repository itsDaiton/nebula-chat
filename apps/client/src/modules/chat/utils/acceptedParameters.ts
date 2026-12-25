import { resolveParameters } from '@nebula-chat/contracts';
import type { ModelParameters } from '@nebula-chat/contracts';
import type { Model } from '@/libs/api/generated/model/model';

/** What is left of `parameters` once each one the Model refuses is dropped, so no send is refused for a stale value. */
export const acceptedParameters = (
  model: Model,
  parameters: ModelParameters,
  isMetered: boolean,
): ModelParameters => {
  const resolution = resolveParameters(model, parameters, { metered: isMetered });
  // A Model closed to the User takes no sends, so nothing is dropped until another is picked.
  if (resolution.ok || !('parameter' in resolution.refusal)) return parameters;
  const rest = { ...parameters, [resolution.refusal.parameter]: undefined };
  return acceptedParameters(model, rest, isMetered);
};
