import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WaitingIndicator } from '@/modules/chat/components/message/WaitingIndicator';
import { renderWithProviders } from '@/test/render';
import { WAITING_PHRASES } from '@/waitingPhrases';

describe('WaitingIndicator', () => {
  it('exposes one stable label and hides the rotating phrase from assistive technology', () => {
    renderWithProviders(<WaitingIndicator />);

    expect(screen.getByRole('status', { name: 'Waiting for reply' })).toBeInTheDocument();
    const phrase = WAITING_PHRASES.find((candidate) => screen.queryByText(candidate));
    expect(phrase).toBeDefined();
    expect(screen.getByText(phrase as string)).toHaveAttribute('aria-hidden', 'true');
  });
});
