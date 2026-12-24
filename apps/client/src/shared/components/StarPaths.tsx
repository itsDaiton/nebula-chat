import type { StarPathsProps } from '@/shared/types/types';

const toneClass = { plain: 'fill-foreground', teal: 'fill-star', rose: 'fill-rose' };

export const StarPaths = ({ stars }: StarPathsProps) =>
  stars.map(({ key, tone, opacity, path }) => (
    <path key={key} d={path} opacity={opacity} className={toneClass[tone]} />
  ));
