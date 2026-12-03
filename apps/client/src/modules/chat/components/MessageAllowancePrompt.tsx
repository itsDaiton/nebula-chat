import { Link } from '@tanstack/react-router';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { AllowanceNotice } from '@/modules/chat/components/AllowanceNotice';
import { useMessageAllowance } from '@/modules/chat/hooks/useMessageAllowance';
import { allowanceLinkClass } from '@/modules/chat/utils/allowanceLinkClass';
import { resources } from '@/resources';

/** Shown once a Guest's message allowance is spent (or a send was refused at it); registering lifts it. */
export const MessageAllowancePrompt = () => {
  const { isGuest } = useAuth();
  const { isSpent } = useMessageAllowance();

  if (!isGuest || !isSpent) return null;

  const { title, action, description } = resources.chat.messageAllowance;

  return (
    <AllowanceNotice title={title}>
      <Link to="/auth" className={allowanceLinkClass}>
        {action}
      </Link>{' '}
      {description}
    </AllowanceNotice>
  );
};
