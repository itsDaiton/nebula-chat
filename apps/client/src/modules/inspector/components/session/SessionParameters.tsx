import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useModel } from '@/modules/chat/hooks/model/useModel';
import { InspectorRow } from '@/modules/inspector/components/InspectorRow';
import { InspectorSection } from '@/modules/inspector/components/InspectorSection';
import type { SessionParametersProps } from '@/modules/inspector/types/types';
import { resources } from '@/resources';
import { effortLabel } from '@/modules/inspector/utils/effortLabel';
import { effortScale } from '@/shared/utils/effortScale';

const { parameters: text } = resources;

/** What the Session last sent; on a new chat, what the composer will. Nothing for a Model that takes no effort. */
export const SessionParameters = ({ model, session }: SessionParametersProps) => {
  const { parameters: draft } = useModel();
  const { isMetered } = useAuth();
  const scale = effortScale(model, isMetered);
  if (!scale) return null;

  const { effort } = session?.parameters ?? draft;

  return (
    <InspectorSection label={text.title}>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2.5 text-sm">
        <InspectorRow label={text.effort} value={effortLabel(effort, scale.defaultLevel)} />
      </dl>
    </InspectorSection>
  );
};
