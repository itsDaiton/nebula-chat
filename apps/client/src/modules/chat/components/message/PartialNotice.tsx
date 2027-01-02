import type { PartialNoticeProps } from '@/modules/chat/types/types';
import { runCardView } from '@/modules/chat/utils/run/cardView';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import { useRun } from '@/modules/runs/hooks/useRun';

/** Under an answer its Run ended early on: what it was written without. */
export const PartialNotice = ({ runId, live }: PartialNoticeProps) => {
  const { data: saved } = useRun(runId);
  const { run } = runCardView({ live, saved, isStreaming: false });
  if (run?.status !== 'partial') return null;

  return <RunEndNotice run={run} className="my-3" />;
};
