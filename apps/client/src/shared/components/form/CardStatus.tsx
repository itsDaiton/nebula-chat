import { FormAlert } from '@/shared/components/form/FormAlert';
import { CardHeading } from '@/shared/components/form/CardHeading';
import type { CardStatusProps } from '@/shared/types/types';

/** A titled outcome in place of a form, with any follow-up actions beneath it. */
export const CardStatus = ({ title, status, message, children }: CardStatusProps) => (
  <div className="flex flex-col gap-4">
    <CardHeading title={title} />
    <FormAlert status={status} message={message} />
    {children}
  </div>
);
