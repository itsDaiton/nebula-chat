import { CircleCheckIcon, CircleXIcon, MailIcon, TriangleAlertIcon } from 'lucide-react';
import { CardHeading } from '@/shared/components/form/CardHeading';
import { OutcomeIcon } from '@/shared/components/form/OutcomeIcon';
import type { CardStatusProps } from '@/shared/types/types';

const outcomes = {
  success: { icon: CircleCheckIcon, className: 'text-success', isFailure: false },
  error: { icon: CircleXIcon, className: 'text-destructive', isFailure: true },
  warning: { icon: TriangleAlertIcon, className: 'text-warning', isFailure: true },
  sent: { icon: MailIcon, className: 'text-muted-foreground', isFailure: false },
};

/** The one result card: an icon in its status colour, what happened, and any follow-up actions beneath it. */
export const CardStatus = ({ title, status, message, children }: CardStatusProps) => {
  const { isFailure, ...icon } = outcomes[status];

  return (
    <div className="flex flex-col">
      <OutcomeIcon {...icon} />
      <CardHeading
        title={title}
        description={isFailure ? <span role="alert">{message}</span> : <output>{message}</output>}
      />
      {children && <div className="mt-5 flex flex-col gap-2">{children}</div>}
    </div>
  );
};
