import { OWN_KEY_PROVIDERS } from '@nebula-chat/contracts';
import { KeySetting } from '@/modules/settings/components/ownKeys/KeySetting';
import { SettingsGroup } from '@/modules/settings/components/dialog/SettingsGroup';
import { useOwnKeys } from '@/modules/settings/hooks/useOwnKeys';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/states/SkeletonList';
import { FieldError } from '@/shared/components/ui/field';

const { off, loading, loadFailed } = resources.settings.ownKeys;

export const KeyList = () => {
  const { data, isPending, isError } = useOwnKeys();

  return (
    <>
      {isPending && (
        <output aria-label={loading} className="flex flex-col gap-2">
          <SkeletonList count={OWN_KEY_PROVIDERS.length} className="h-[4.25rem] rounded-lg" />
        </output>
      )}
      {isError && <FieldError>{loadFailed}</FieldError>}
      {data?.enabled === false && (
        <p role="note" className="text-sm">
          {off}
        </p>
      )}
      {data?.enabled && (
        <SettingsGroup>
          {OWN_KEY_PROVIDERS.map((provider) => (
            <KeySetting
              key={provider}
              provider={provider}
              stored={data.keys.find((key) => key.provider === provider)}
            />
          ))}
        </SettingsGroup>
      )}
    </>
  );
};
