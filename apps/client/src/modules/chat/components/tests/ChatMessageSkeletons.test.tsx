import { describe, expect, it } from 'vitest';
import { ChatMessageSkeletons } from '@/modules/chat/components/ChatMessageSkeletons';
import { render } from '@testing-library/react';

describe('ChatMessageSkeletons', () => {
  it('renders the given number of placeholder rows, alternating user and assistant', () => {
    const { container } = render(<ChatMessageSkeletons count={3} />);

    // A user row is one bubble; an assistant row is three lines of text.
    expect([...container.children].map((row) => row.childElementCount)).toEqual([1, 3, 1]);
  });
});
