import { get_encoding } from 'tiktoken';

let encoder: ReturnType<typeof get_encoding> | undefined;

// tiktoken's cost grows with the square of an unbroken run, so encode slices that end where every encoding splits too.
// Only a run of over 768 characters is cut inside; 3 and 256 divide 768, so digits or one repeated character count the same.
const SLICE =
  /.{0,767}(?:\p{L}(?![\p{L}\p{M}'])|\p{N}(?!\p{N})|\S(?=[^\S\r\n])|[\r\n](?=[^\s/]))|.{1,768}/gsu;

/** By `cl100k_base`: close enough to every supported Model's tokenizer to hold a user Message to the prompt budget. */
export const exceedsTokens = (text: string, limit: number): boolean => {
  // A token covers at least one byte, so text this short needs no tokenizer.
  if (Buffer.byteLength(text) <= limit) return false;
  encoder ??= get_encoding('cl100k_base');
  let tokens = 0;
  for (const [slice] of text.matchAll(SLICE)) {
    // `encode` throws on text such as `<|endoftext|>`.
    tokens += encoder.encode_ordinary(slice).length;
    if (tokens > limit) return true;
  }
  return false;
};
