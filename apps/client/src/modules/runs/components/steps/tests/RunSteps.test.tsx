import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RunSteps } from '@/modules/runs/components/steps/RunSteps';
import type { RunStep, RunStepsProps } from '@/modules/runs/types/types';
import { resources } from '@/resources';
import { aStep } from '@/test/runs';

const { stepUnfinished } = resources.runs;

const steps: RunStep[] = [
  aStep('language', 'intake', 'language', 0.8),
  aStep('session', 'intake', 'session', 2.1),
  aStep('plan-1', 'orchestrator', 'orchestrator', 3.4, { turn: 1 }),
  aStep('analyst-1', 'delegate', 'analyst', 6, { turn: 1, parentStepId: 'plan-1' }),
  aStep('critic-1', 'delegate', 'critic', 3, {
    turn: 1,
    parentStepId: 'plan-1',
    status: 'failed',
  }),
  aStep('output', 'output', 'output', 0, {
    status: 'running',
    startedAt: undefined,
    finishedAt: null,
  }),
];

const renderSteps = (props: Partial<RunStepsProps<RunStep>> = {}) =>
  render(<RunSteps steps={steps} isLive {...props} />);

const rowsOf = (group: string) =>
  within(screen.getByRole('region', { name: group }))
    .getAllByRole('listitem')
    .map((row) => `${row.textContent}: ${within(row).getByRole('img').getAttribute('aria-label')}`);

describe('RunSteps', () => {
  it('groups the Steps by Intake, each turn with the Agents it dispatched, then the answer', () => {
    renderSteps();

    expect(screen.getAllByRole('region').map((group) => group.getAttribute('aria-label'))).toEqual([
      'Intake',
      'Turn 1',
      'Answer',
    ]);
    expect(rowsOf('Intake')).toEqual([
      'Detecting the language0.8s: Completed',
      'Summarising the Session2.1s: Completed',
    ]);
    expect(rowsOf('Turn 1')).toEqual([
      'Planning the workorchestrator3.4s: Completed',
      'Analysinganalyst6.0s: Completed',
      'ReviewingcriticFailed: Failed',
    ]);
    expect(rowsOf('Answer')).toEqual(['Writing the answeroutput: Running']);
  });

  it('counts a running Step up beside a sibling that already failed', () => {
    const startedAt = new Date(Date.now() - 4000).toISOString();
    renderSteps({
      steps: steps.map((step) =>
        step.name === 'analyst'
          ? { ...step, status: 'running', startedAt, finishedAt: null }
          : step,
      ),
    });

    expect(rowsOf('Turn 1')).toEqual([
      'Planning the workorchestrator3.4s: Completed',
      expect.stringMatching(/^Analysinganalyst[3-6]\.\ds: Running$/),
      'ReviewingcriticFailed: Failed',
    ]);
  });

  it('counts the Steps that ran side by side', () => {
    renderSteps();

    expect(
      within(screen.getByRole('region', { name: 'Intake' })).getByText('2 in parallel'),
    ).toBeInTheDocument();
  });

  it('shows a Step the Run never finished as such, with no time', () => {
    renderSteps({ isLive: false });

    expect(rowsOf('Answer')).toEqual([`Writing the answeroutput: ${stepUnfinished}`]);
  });

  it('lists a Run with no Orchestrator turns flat, under no group', () => {
    renderSteps({ steps: steps.filter(({ turn }) => turn === 0) });

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('opens a Step in place when there is a detail to show', async () => {
    renderSteps({ renderDetail: ({ id }) => <p>detail of {id}</p> });
    const row = screen.getByRole('button', { name: /Reviewing/ });

    await userEvent.click(row);

    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('detail of critic-1')).toBeInTheDocument();
    expect(screen.queryByText('detail of analyst-1')).not.toBeInTheDocument();
  });
});
