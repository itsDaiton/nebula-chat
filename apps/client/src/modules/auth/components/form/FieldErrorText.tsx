import { InfoIcon } from 'lucide-react';
import type { FieldErrorTextProps } from '@/modules/auth/types/types';
import { FieldError } from '@/shared/components/ui/field';

export const FieldErrorText = ({ id, message }: FieldErrorTextProps) =>
  message && (
    <FieldError id={id} className="flex items-center gap-1.5 text-xs">
      <InfoIcon aria-hidden className="size-[13px] shrink-0" />
      {message}
    </FieldError>
  );
