import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { matchesGlob } from 'node:path';

const RULES_DIR = '.claude/rules';

// A rule's prefix names the AGENTS.md whose Topic rules table must list it.
const LISTED_IN: Record<string, string> = {
  client: 'apps/client/AGENTS.md',
  server: 'apps/server/AGENTS.md',
  worker: 'apps/worker/AGENTS.md',
  cli: 'apps/cli/AGENTS.md',
  libs: 'AGENTS.md',
};

const trackedFiles = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');

const globsOf = (text: string): string[] => {
  const header = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
  return [...header.matchAll(/^\s+- '([^']+)'/gm)].map((match) => match[1]);
};

const problems: string[] = [];

for (const file of readdirSync(RULES_DIR).filter((name) => name.endsWith('.md'))) {
  const name = file.replace(/\.md$/, '');
  const globs = globsOf(readFileSync(`${RULES_DIR}/${file}`, 'utf8'));
  if (globs.length === 0) problems.push(`${file}: no paths: globs, so it never loads`);
  for (const glob of globs) {
    if (!trackedFiles.some((path) => matchesGlob(path, glob))) {
      problems.push(`${file}: the glob '${glob}' matches no tracked file`);
    }
  }
  const agents = LISTED_IN[name.split('-')[0]];
  if (!agents || !existsSync(agents)) {
    problems.push(`${file}: no AGENTS.md is known for the prefix '${name.split('-')[0]}'`);
  } else if (!readFileSync(agents, 'utf8').includes(`${RULES_DIR}/${file}`)) {
    problems.push(`${file}: not listed in ${agents}`);
  }
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('Every rule loads and is listed.\n');
