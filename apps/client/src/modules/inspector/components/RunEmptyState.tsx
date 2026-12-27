import { WorkflowIcon } from 'lucide-react';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/StateMessage';

const { run: text } = resources.inspector;

export const RunEmptyState = () => (
  <StateMessage icon={WorkflowIcon} title={text.emptyTitle} description={text.emptyHint} />
);
