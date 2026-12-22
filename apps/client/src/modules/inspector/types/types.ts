import type { ReactNode } from 'react';
import type { Message } from '@/libs/api/generated/model/message';
import type { Run } from '@/libs/api/generated/model/run';
import type { Session } from '@/libs/api/generated/model/session';
import type { Step } from '@/libs/api/generated/model/step';
import type { StepGroup } from '@/modules/runs/types/types';

export type InspectorProps = {
  onClose: () => void;
};

export type InspectorSectionProps = {
  label: string;
  children: ReactNode;
};

export type InspectorRowProps = {
  label: string;
  value: ReactNode;
  tone?: 'destructive';
};

export type FullContentDialogProps = {
  trigger: string;
  triggerClassName: string;
  title: ReactNode;
  description: string;
  children: ReactNode;
};

export type ClippedPreviewProps = {
  children: ReactNode;
};

export type RunViewProps = {
  runId: string;
  /** An Admin's read of another User's Run, which is never served from cache. */
  audited?: boolean;
};

export type RunProps = {
  run: Run;
};

export type RunBriefProps = {
  brief: NonNullable<Run['brief']>;
};

export type BriefPart = {
  agent: string;
  text: string;
};

export type RunBriefDialogProps = {
  parts: BriefPart[];
};

export type RunStepGroupProps = {
  group: StepGroup<Step>;
};

export type StepProps = {
  step: Step;
};

export type StepIoProps = {
  label: string;
  value: unknown;
};

export type StepModelNameProps = {
  model: string;
};

export type SessionActivityProps = {
  session: Pick<Session, 'createdAt'>;
  /** Absent until they load. */
  messages: Message[] | undefined;
};
