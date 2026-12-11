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

export const countTokens = (text: string, model?: string): number =>
  getEncoder(model).encode(text).length;
