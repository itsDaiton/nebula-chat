import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

type Hit = { file: string; line: number; comment: string; name: string };

const STOP = new Set([
  'the',
  'and',
  'for',
  'that',
  'this',
  'with',
  'from',
  'into',
  'its',
  'are',
  'was',
  'one',
  'each',
  'any',
  'all',
  'when',
  'then',
  'than',
  'has',
  'have',
  'not',
  'but',
  'can',
  'will',
  'out',
  'per',
]);
// A comment may add this many words beyond the identifier's before it says something the code doesn't.
const EXTRA_WORDS = 2;

const stem = (word: string): string => word.replace(/(ing|ed|es|s)$/, '');

const words = (text: string): string[] =>
  text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 2 && !STOP.has(word))
    .map(stem);

const DECLARATION =
  /^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:readonly\s+)?(?:async\s+)?(?:(?:const|let|var|type|class|function|enum|interface)\s+)?([A-Za-z_$][\w$]*)\??\s*[:=(<]/;

const proseOf = (raw: string[]): string =>
  raw
    .map((line) => line.replace(/^\s*(\/\*+|\*\/|\*|\/\/)\s?|\s*\*\/\s*$/g, '').trim())
    .filter((line) => line && !line.startsWith('@'))
    .join(' ');

export const restatingComments = (file: string, source: string): Hit[] => {
  const lines = source.split('\n');
  const hits: Hit[] = [];
  let index = 0;
  while (index < lines.length) {
    const trimmed = lines[index].trim();
    const isBlock = trimmed.startsWith('/*');
    const isLine = trimmed.startsWith('//');
    if (!isBlock && !isLine) {
      index += 1;
      continue;
    }
    let end = index;
    if (isBlock) while (!lines[end].includes('*/')) end += 1;
    else while (end + 1 < lines.length && lines[end + 1].trim().startsWith('//')) end += 1;
    const comment = proseOf(lines.slice(index, end + 1));
    const next = lines.slice(end + 1).find((line) => line.trim() !== '');
    const name = next ? DECLARATION.exec(next)?.[1] : undefined;
    if (name && comment) {
      const nameWords = new Set(words(name));
      const commentWords = words(comment);
      const covered = [...nameWords].every((word) => commentWords.includes(word));
      const extra = commentWords.filter((word) => !nameWords.has(word)).length;
      if (nameWords.size > 0 && covered && extra <= EXTRA_WORDS) {
        hits.push({ file, line: index + 1, comment, name });
      }
    }
    index = end + 1;
  }
  return hits;
};

const SOURCES = /^(apps|libs)\/[^/]+\/src\/.*\.tsx?$|^scripts\/.*\.ts$/;
const SKIPPED = /\/(tests?|generated)\/|\.gen\.ts$|\.test\.tsx?$/;

const [, , ...args] = process.argv;
const files =
  args.length > 0
    ? args
    : execFileSync('git', ['ls-files'], { encoding: 'utf8' })
        .split('\n')
        .filter((file) => SOURCES.test(file) && !SKIPPED.test(file));
const hits = files.flatMap((file) => restatingComments(file, readFileSync(file, 'utf8')));
for (const hit of hits) {
  process.stdout.write(`${hit.file}:${hit.line}: restates \`${hit.name}\`: ${hit.comment}\n`);
}
process.exit(hits.length > 0 ? 1 : 0);
