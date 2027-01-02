import { WorkflowIcon } from 'lucide-react';
import { resources } from '@/resources';
import { StateMessage } from '@/shared/components/states/StateMessage';

const { run: text } = resources.inspector;

export const RunEmpty = () => (
  <StateMessage icon={WorkflowIcon} title={text.emptyTitle} description={text.emptyHint} />
);
