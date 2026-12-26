import type { SseFrame } from '@/modules/chat/types/types';

const frameOf = (block: string): SseFrame | null => {
  let event: string | null = null;
  let id: string | undefined;
  const data: string[] = [];
  for (const line of block.split('\n')) {
    if (line.startsWith('event: ')) event = line.slice(7);
    else if (line.startsWith('data: ')) data.push(line.slice(6));
    else if (line.startsWith('id: ')) id = line.slice(4);
    // `:` comments (keep-alives) carry nothing the reply needs.
  }
  if (event === null) return null;
  return { event, data: data.join('\n'), ...(id === undefined ? {} : { id }) };
};

// The events of an SSE body, in order; one split across reads is buffered until its blank line arrives.
// `onBytes` runs for every read, a keep-alive's too.
export const parseSseStream = async function* (
  body: ReadableStream<Uint8Array>,
  onBytes?: () => void,
): AsyncGenerator<SseFrame> {
  const reader = body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      onBytes?.();
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        const frame = frameOf(block);
        if (frame) yield frame;
      }
    }
  } finally {
    reader.releaseLock();
  }
};
