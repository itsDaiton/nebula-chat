import { AllowanceNotice } from '@/modules/chat/components/AllowanceNotice';
import { useSpendAllowance } from '@/modules/chat/hooks/useSpendAllowance';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';
import { formatUtcDay } from '@/shared/utils/format/date';

/** Shown once a verified user's spend allowance is used up (or a send was refused at it); it resets with the UTC month. */
export const SpendAllowancePrompt = () => {
  const { allowance, isSpent } = useSpendAllowance();
  const openSettings = useSettingsDialogStore((state) => state.openSettings);

  if (!isSpent) return null;

  const { title, resumes, useOwnKey } = resources.chat.spendAllowance;

  return (
    <AllowanceNotice title={title}>
      {resumes(allowance ? formatUtcDay(allowance.resetsAt) : undefined)}{' '}
      <button type="button" className="underline" onClick={() => openSettings('keys')}>
        {useOwnKey}
      </button>
    </AllowanceNotice>
  );
};
