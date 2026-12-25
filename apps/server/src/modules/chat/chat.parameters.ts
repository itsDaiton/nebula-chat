import { getModel, resolveParameters } from '@nebula-chat/contracts';
import type { ModelParameters, ParameterRefusal, ResolvedParameters } from '@nebula-chat/contracts';
import {
  InvalidParameterError,
  ModelNotAllowedError,
  ModelRetiredError,
} from '@nebula-chat/errors';
import type { AppError } from '@nebula-chat/errors';

const refusalError = (model: string, refusal: ParameterRefusal): AppError => {
  switch (refusal.reason) {
    case 'retired':
      return new ModelRetiredError(model);
    case 'premium':
      return new ModelNotAllowedError(model);
    case 'undeclared':
      return new InvalidParameterError(`The Model ${model} takes no ${refusal.parameter}.`);
    case 'outOfRange':
      return new InvalidParameterError(
        `The Model ${model} does not take the ${refusal.parameter} asked for.`,
      );
    case 'needsOtherEffort':
      return new InvalidParameterError(
        `The Model ${model} does not take a ${refusal.parameter} at this effort.`,
      );
    case 'aboveMeteredCap':
      return new InvalidParameterError(
        `The ${refusal.parameter} asked for is above what an account without a verified email can use.`,
      );
  }
};

/** What a Direct reply on `model` is made with; a Model closed to the User or a Parameter it does not take is refused (ADR-0041). */
export const parametersForReply = (
  model: string,
  requested: ModelParameters,
  metered: boolean,
): ResolvedParameters => {
  const resolution = resolveParameters(getModel(model), requested, { metered });
  if (!resolution.ok) throw refusalError(model, resolution.refusal);
  return resolution.parameters;
};
