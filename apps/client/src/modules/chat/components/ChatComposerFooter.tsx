import { MessageAllowanceCounter } from '@/modules/chat/components/MessageAllowanceCounter';
import { useShownAllowance } from '@/modules/chat/hooks/useShownAllowance';
import { resources } from '@/resources';

/** The line under the composer: an allowance, otherwise the usual disclaimer. */
export const ChatComposerFooter = () => {
  const showsCounter = useShownAllowance() !== null;

  return showsCounter ? (
    <MessageAllowanceCounter />
  ) : (
    <p className="px-1.5 pt-2 text-center text-[11.5px] text-faint">
      {resources.chat.composer.disclaimer}
    </p>
  );
};
