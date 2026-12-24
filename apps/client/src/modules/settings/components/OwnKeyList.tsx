import { OWN_KEY_PROVIDERS } from '@nebula-chat/contracts';
import { OwnKeySetting } from '@/modules/settings/components/OwnKeySetting';
import { SettingsGroup } from '@/modules/settings/components/SettingsGroup';
import { useOwnKeys } from '@/modules/settings/hooks/useOwnKeys';
import { resources } from '@/resources';
import { SkeletonList } from '@/shared/components/SkeletonList';
import { FieldError } from '@/shared/components/ui/field';

const { off, loading, loadFailed } = resources.settings.ownKeys;

export const OwnKeyList = () => {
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
        <p role="note" className="text-base">
          {off}
        </p>
      )}
      {data?.enabled && (
        <SettingsGroup>
          {OWN_KEY_PROVIDERS.map((provider) => (
            <OwnKeySetting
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
