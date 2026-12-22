import { MessageAllowanceCounter } from '@/modules/chat/components/MessageAllowanceCounter';
import { useAllowance } from '@/modules/chat/hooks/useAllowance';
import { resources } from '@/resources';

/** The line under the composer: what is left of an allowance, otherwise the usual disclaimer. */
export const ChatComposerFooter = () => {
  const allowance = useAllowance();

  return allowance?.status === 'left' ? (
    <MessageAllowanceCounter />
  ) : (
    <p className="px-1.5 pt-2 text-center text-[11.5px] text-faint">
      {resources.chat.composer.disclaimer}
    </p>
  );
};
