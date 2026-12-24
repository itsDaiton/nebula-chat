import type { ReactNode } from 'react';
import type { Run } from '@/libs/api/generated/model/run';
import type { RunStatus } from '@/libs/api/generated/model/runStatus';
import type { Step } from '@/libs/api/generated/model/step';
import type { StepStatus } from '@/libs/api/generated/model/stepStatus';

export type InspectorState = {
  selectedRunId: string | null;
  /** The User picked a Run: select it and open the Inspector. */
  selectRun: (runId: string) => void;
  /** Selects a Run that just started; on mobile the sheet stays down, over the chat's own progress. */
  showRun: (runId: string) => void;
  /** Sets the selection with no panel change: the newest Run of a Session just opened, or none. */
  restoreRun: (runId: string | null) => void;
};

/** What the Run views need of a Step: a saved Step has it all, a streamed one everything but its times and error. */
export type RunStep = Pick<
  Step,
  'id' | 'name' | 'phase' | 'status' | 'turn' | 'parentStepId' | 'attempt'
> &
  Partial<Pick<Step, 'error' | 'startedAt' | 'finishedAt'>>;

/** A Run as the views read it: its status (null while it has not ended) and its Steps. */
export type RunSummary = {
  status: RunStatus | null;
  steps: RunStep[];
  brief?: Run['brief'];
};

export type Timed = {
  startedAt?: string | null;
  finishedAt?: string | null;
};

/** A Step in its group, indented under the Step that started it. */
export type StepRow<T extends RunStep = RunStep> = {
  step: T;
  depth: number;
};

export type StepGroup<T extends RunStep = RunStep> = {
  key: string;
  kind: 'intake' | 'turn' | 'output';
  turn: number;
  /** How many of the group's Steps ran side by side; 0 when none did. */
  parallel: number;
  rows: StepRow<T>[];
};

export type RunStatusBadgeProps = {
  status: RunStatus;
  /** Leads with a dot in the status colour. */
  withDot?: boolean;
  className?: string;
};

export type RunStatusTextProps = Pick<RunStatusBadgeProps, 'status' | 'withDot'>;

export type StepClockProps = { startedAt: string };

export type RunStepRowProps = {
  step: RunStep;
  /** The Run is still going, so a Step without an end is running rather than cut short. */
  isLive: boolean;
};

export type RunStepRailsProps = {
  depth: number;
  /** The depths whose line runs on to a Step further down. */
  rails: number[];
};

type StepOptions<T extends RunStep> = {
  isLive: boolean;
  /** What a selected Step opens underneath; without it the Steps are plain lines. */
  renderDetail?: (step: T) => ReactNode;
};

export type RunStepProps<T extends RunStep> = StepRow<T> & StepOptions<T> & { rails: number[] };

export type RunStepListProps<T extends RunStep> = StepOptions<T> & { rows: StepRow<T>[] };

export type RunStepGroupProps<T extends RunStep> = StepOptions<T> & { group: StepGroup<T> };

export type RunStepsProps<T extends RunStep> = StepOptions<T> & {
  steps: T[];
  className?: string;
};

export type StepStatusIconProps = {
  status: StepStatus;
};

export type RunEndNoticeProps = {
  run: RunSummary;
  className?: string;
};

export type RunEndExplanation = {
  title: string;
  reason: string;
};
