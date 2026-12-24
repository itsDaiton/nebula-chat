import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getGetRunMockHandler } from '@/libs/api/generated/runs/runs.msw';
import { PartialAnswerNotice } from '@/modules/chat/components/PartialAnswerNotice';
import type { RunProgress } from '@/modules/chat/types/types';
import { server } from '@/test/msw';
import { renderWithProviders } from '@/test/render';
import { aRun, RUN_ID } from '@/test/runs';

const renderNotice = (run = aRun(), live?: RunProgress) => {
  server.use(getGetRunMockHandler(run));
  return renderWithProviders(<PartialAnswerNotice runId={RUN_ID} live={live} />);
};

describe('PartialAnswerNotice', () => {
  it('names the Agent a partial answer was written without', async () => {
    renderNotice();

    expect(await screen.findByRole('note')).toHaveTextContent(
      'Partial answer. Reviewing (critic) failed in turn 2, so the answer was written without it.',
    );
  });

  it('names an Intake Agent missing from the Brief, which only the saved Run knows', async () => {
    const brief = { language: null, session: null, missing: ['language'] };
    renderNotice(aRun({ brief, steps: [] }), { status: 'partial', steps: [] });

    await waitFor(() =>
      expect(screen.getByRole('note')).toHaveTextContent(
        'Detecting the language (language) failed, so the answer was written without it.',
      ),
    );
  });

  it('says nothing under the answer of a Run that failed, whose card states the reason', () => {
    renderNotice(aRun({ status: 'failed' }), { status: 'failed', steps: [] });

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
