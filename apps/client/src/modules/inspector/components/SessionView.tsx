import { InfoIcon } from 'lucide-react';
import { useParams } from '@tanstack/react-router';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import { SessionActivity } from '@/modules/inspector/components/SessionActivity';
import { useModel } from '@/modules/chat/hooks/useModel';
import { findLastModel } from '@/modules/chat/utils/findLastModel';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { Notice } from '@/shared/components/Notice';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { formatTokens } from '@/shared/utils/format/tokens';
import { useSessionDetail } from '@/shared/hooks/useSessionDetail';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';

const { session: text } = resources.inspector;

export const SessionView = () => {
  const { id } = useParams({ strict: false });
  const { selectedModel } = useModel();
  const { models } = useModelCatalog();
  const { data: session } = useSessionDetail(id);
  const { data: messages } = useSessionMessages(id);
  // The Session shows the Model it actually used; the composer's pick only stands in when none is recorded.
  const usedModel = (messages && findLastModel(messages)) ?? selectedModel;
  const model = findModel(models, usedModel);

  return (
    <div className="flex flex-col gap-4 p-3.5">
      {!id && <Notice icon={InfoIcon}>{text.newChatNotice}</Notice>}
      <InspectorSection label={text.model}>
        <div className="flex items-center gap-2.5 rounded-[10px] border border-border bg-raised p-3">
          {model && <ProviderLogo provider={model.provider} className="size-5" />}
          <div className="min-w-0">
            <p className="truncate font-medium">{model?.label ?? usedModel}</p>
            <p className="truncate font-mono text-[11px] text-faint">{usedModel}</p>
          </div>
        </div>
      </InspectorSection>
      {model && (
        <InspectorSection label={text.limits}>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 text-[12.5px]">
            <InspectorRow
              label={text.contextWindow}
              value={text.tokens(formatTokens(model.contextWindow))}
            />
            <InspectorRow
              label={text.maxOutput}
              value={text.tokens(formatTokens(model.maxOutput))}
            />
          </dl>
        </InspectorSection>
      )}
      {session && <SessionActivity session={session} messages={messages} />}
    </div>
  );
};
