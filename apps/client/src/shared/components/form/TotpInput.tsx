import { REGEXP_ONLY_DIGITS } from 'input-otp';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/shared/components/ui/input-otp';
import type { TotpInputProps } from '@/shared/types/types';

const LARGE_SLOT =
  'h-[50px] w-10 rounded-[10px] border border-border-strong bg-canvas font-mono text-xl font-medium first:rounded-[10px] first:border last:rounded-[10px] data-[active=true]:border-foreground data-[active=true]:ring-0 sm:w-11 dark:bg-raised';
const COMPACT_SLOT =
  'size-10 rounded-lg border font-mono text-base first:rounded-lg first:border last:rounded-lg';

const HALF = TOTP_CODE_LENGTH / 2;
const indexes = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

/** The one-time code input: six digits, pasted as "123 456" or not. `large` is the sign-in card's, split in two. */
export const TotpInput = ({ size = 'compact', ...props }: TotpInputProps) => (
  <InputOTP
    maxLength={TOTP_CODE_LENGTH}
    pattern={REGEXP_ONLY_DIGITS}
    inputMode="numeric"
    autoComplete="one-time-code"
    // Apps show the code as "123 456", so a paste keeps only its digits.
    pasteTransformer={(text) => text.replaceAll(/\D/g, '')}
    containerClassName={size === 'large' ? 'gap-2' : undefined}
    {...props}
  >
    {size === 'large' ? (
      <>
        <InputOTPGroup className="gap-2">
          {indexes(0, HALF).map((index) => (
            <InputOTPSlot key={index} index={index} className={LARGE_SLOT} />
          ))}
        </InputOTPGroup>
        <InputOTPSeparator className="w-2.5 text-faint [&_svg]:w-2.5" />
        <InputOTPGroup className="gap-2">
          {indexes(HALF, TOTP_CODE_LENGTH).map((index) => (
            <InputOTPSlot key={index} index={index} className={LARGE_SLOT} />
          ))}
        </InputOTPGroup>
      </>
    ) : (
      <InputOTPGroup className="gap-2">
        {indexes(0, TOTP_CODE_LENGTH).map((index) => (
          <InputOTPSlot key={index} index={index} className={COMPACT_SLOT} />
        ))}
      </InputOTPGroup>
    )}
  </InputOTP>
);
