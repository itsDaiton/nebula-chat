import type { ModelBlock } from '@/modules/chat/types/types';
import { resources } from '@/resources';

const { modelPicker, retiredModel } = resources.chat;

export const MODEL_BLOCK_TEXT: Record<ModelBlock, string> = {
  retired: retiredModel.notice,
  'sign-up': modelPicker.signUpToUse,
  verify: modelPicker.verifyToUse,
};
