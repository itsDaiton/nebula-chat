import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RunEndNotice } from '@/modules/runs/components/RunEndNotice';
import type { RunStep, RunSummary } from '@/modules/runs/types/types';
import { resources } from '@/resources';

const { end } = resources.runs;

const aStep = (
  phase: RunStep['phase'],
  status: RunStep['status'],
  name: string,
  turn = 0,
): RunStep => ({ id: name, attempt: 1, phase, name, status, turn, parentStepId: null });

const note = (run: RunSummary) => {
  render(<RunEndNotice run={run} />);
  return screen.queryByRole('note');
};

describe('RunEndNotice', () => {
  it('names the Intake Agent that failed under a partial answer', () => {
    expect(
      note({ status: 'partial', steps: [aStep('intake', 'failed', 'language')] }),
    ).toHaveTextContent(
      `${end.partialTitle} ${end.agentFailed('Detecting the language', 'language')}`,
    );
  });

  it('reads a failed Run the same live and saved: the last failed Step’s error, else the fallback', () => {
    const failed = {
      ...aStep('delegate', 'failed', 'critic', 1),
      error: {
        success: false as const,
        error: 'Internal' as const,
        message: 'The model timed out',
      },
    };

    expect(note({ status: 'failed', steps: [failed] })).toHaveTextContent(
      `${end.failedTitle} The model timed out`,
    );
  });
});
