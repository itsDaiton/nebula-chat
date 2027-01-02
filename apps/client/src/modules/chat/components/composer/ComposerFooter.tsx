import { AllowanceCounter } from '@/modules/chat/components/composer/AllowanceCounter';
import { useAllowance } from '@/modules/chat/hooks/composer/useAllowance';
import { resources } from '@/resources';

/** The line under the composer: what is left of an allowance, otherwise the usual disclaimer. */
export const ComposerFooter = () => {
  const allowance = useAllowance();

  return allowance?.status === 'left' ? (
    <AllowanceCounter />
  ) : (
    <p className="px-1.5 pt-2.5 text-center text-xs text-faint">
      {resources.chat.composer.disclaimer}
    </p>
  );
};
