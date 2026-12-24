import { describe, expect, it } from 'vitest';
import { ChatMessageSkeletons } from '@/modules/chat/components/ChatMessageSkeletons';
import { render } from '@testing-library/react';

describe('ChatMessageSkeletons', () => {
  it('draws a user row, then an assistant row', () => {
    const { container } = render(<ChatMessageSkeletons />);

    // A user row is one bubble; an assistant row is lines of text around a block.
    expect([...container.children].map((row) => row.childElementCount)).toEqual([1, 6]);
  });
});
