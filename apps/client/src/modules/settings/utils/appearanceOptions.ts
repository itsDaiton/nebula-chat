import { resources } from '@/resources';
import type { AppearanceOptions } from '@/modules/settings/types/types';

const { font, responseFont, textSize, width, motion } = resources.settings.appearance;

export const THEMES = ['system', 'light', 'dark'] as const;

// Each list is typed from the store, so a value the store adds or drops fails the typecheck here.
export const FONT_OPTIONS: AppearanceOptions<'font'> = [
  { value: 'geist', label: font.geist },
  { value: 'system', label: font.system },
];

export const RESPONSE_FONT_OPTIONS: AppearanceOptions<'responseFont'> = [
  { value: 'match', label: responseFont.match },
  { value: 'geist', label: responseFont.geist },
  { value: 'system', label: responseFont.system },
];

export const TEXT_SIZE_OPTIONS: AppearanceOptions<'transcriptSize'> = [
  { value: 'small', label: textSize.small },
  { value: 'medium', label: textSize.medium },
  { value: 'large', label: textSize.large },
];

export const WIDTH_OPTIONS: AppearanceOptions<'transcriptWidth'> = [
  { value: 'narrow', label: width.narrow },
  { value: 'wide', label: width.wide },
];

export const MOTION_OPTIONS: AppearanceOptions<'motion'> = [
  { value: 'system', label: motion.system },
  { value: 'reduced', label: motion.reduced },
  { value: 'full', label: motion.full },
];
