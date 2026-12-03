import { modelCallRepository } from '@server/modules/modelCall/modelCall.repository';

export const modelCallService = {
  sumCostUsd: (userId: string, from: Date, to: Date) =>
    modelCallRepository.sumCostUsd(userId, from, to),
};
