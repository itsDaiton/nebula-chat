import { InfoIcon } from 'lucide-react';
import { useParams } from '@tanstack/react-router';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import { SessionActivity } from '@/modules/inspector/components/session/SessionActivity';
import { SessionParameters } from '@/modules/inspector/components/session/SessionParameters';
import { useModel } from '@/modules/chat/hooks/model/useModel';
import { findLastModel } from '@/shared/utils/findLastModel';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { Notice } from '@/shared/components/states/Notice';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';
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
    <div className="flex flex-col gap-[22px] p-3.5">
      {!id && <Notice icon={InfoIcon}>{text.newChatNotice}</Notice>}
      <section className="flex items-center gap-3">
        <h2 className="sr-only">{text.model}</h2>
        {model && <ProviderLogo provider={model.provider} className="size-[22px]" />}
        <div className="min-w-0">
          <p className="truncate text-lg leading-tight font-medium">{model?.label ?? usedModel}</p>
          <p className="truncate text-xs text-muted-foreground">{usedModel}</p>
        </div>
      </section>
      {model && (
        <InspectorSection label={text.limits}>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 text-sm">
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
      {model && <SessionParameters model={model} session={session} />}
      {session && <SessionActivity session={session} messages={messages} />}
    </div>
  );
};
