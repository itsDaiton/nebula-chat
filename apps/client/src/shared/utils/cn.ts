import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge doesn't know our 11px step, so it would read `text-2xs` as a colour.
const twMerge = extendTailwindMerge({ extend: { theme: { text: ['2xs'] } } });

// Later Tailwind classes win over conflicting earlier ones, so a caller's className overrides a variant.
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
