import { get_encoding, type Tiktoken, type TiktokenEncoding } from 'tiktoken';
import { findModel } from '@nebula-chat/contracts';

const encoders = new Map<TiktokenEncoding, Tiktoken>();

// A Model outside the catalog counts by cl100k_base.
const getEncoder = (model?: string): Tiktoken => {
  const encoding = (model && findModel(model)?.tokenizer) || 'cl100k_base';
  let encoder = encoders.get(encoding);
  if (!encoder) {
    encoder = get_encoding(encoding);
    encoders.set(encoding, encoder);
  }
  return encoder;
};

// tiktoken's cost grows with the square of an unbroken run, so encode slices that end where every encoding splits too.
// Only a run of over 768 characters is cut inside; 3 and 256 divide 768, so digits or one repeated character count the same.
const SLICE =
  /.{0,767}(?:\p{L}(?![\p{L}\p{M}'])|\p{N}(?!\p{N})|\S(?=[^\S\r\n])|[\r\n](?=[^\s/]))|.{1,768}/gsu;

export const countTokens = (text: string, model?: string): number => {
  const encoder = getEncoder(model);
  let tokens = 0;
  // `encode` throws on text such as `<|endoftext|>`.
  for (const [slice] of text.matchAll(SLICE)) tokens += encoder.encode_ordinary(slice).length;
  return tokens;
};
