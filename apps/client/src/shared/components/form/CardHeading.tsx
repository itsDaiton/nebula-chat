import type { CardHeadingProps } from '@/shared/types/types';

export const CardHeading = ({ title, description }: CardHeadingProps) => (
  <div className="flex flex-col gap-1">
    <h1 className="text-xl font-semibold tracking-[-0.02em]">{title}</h1>
    {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
  </div>
);
