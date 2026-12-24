import type { PartialAnswerNoticeProps } from '@/modules/chat/types/types';
import { runCardView } from '@/modules/chat/utils/runCardView';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import { useRun } from '@/modules/runs/hooks/useRun';

/** Under an answer its Run ended early on: what it was written without. */
export const PartialAnswerNotice = ({ runId, live }: PartialAnswerNoticeProps) => {
  const { data: saved } = useRun(runId);
  const { run } = runCardView({ live, saved, isStreaming: false });
  if (run?.status !== 'partial') return null;

  return <RunEndNotice run={run} className="my-3" />;
};
