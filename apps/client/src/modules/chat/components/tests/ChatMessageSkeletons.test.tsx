import { describe, expect, it } from 'vitest';
import { ChatMessageSkeletons } from '@/modules/chat/components/ChatMessageSkeletons';
import { renderWithProviders } from '@/test/render';

describe('ChatMessageSkeletons', () => {
  it('renders a group of skeletons', () => {
    const { container } = renderWithProviders(<ChatMessageSkeletons />);

    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(1);
  });
});
