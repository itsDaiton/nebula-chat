import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, matchesGlob, normalize } from 'node:path';

type Check = (files: string[]) => string[];

const read = (path: string): string => readFileSync(path, 'utf8');

const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8' });

const GENERATED = /\/generated\/|\.gen\.ts$/;

const noBarrels: Check = (files) =>
  files
    .filter((file) => /^(apps|libs)\/[^/]+\/src\/(.+\/)?index\.ts$/.test(file))
    .filter((file) => !GENERATED.test(file) && !/^libs\/[^/]+\/src\/index\.ts$/.test(file))
    .map(
      (file) =>
        `${file}: a barrel. Import from the defining file; only libs/*/src/index.ts may re-export.`,
    );

const libsAreReleased: Check = (files) => {
  const config = read('release-please-config.json');
  const libs = new Set(
    files.filter((file) => file.startsWith('libs/')).map((file) => file.split('/')[1]),
  );
  return [...libs].flatMap((lib) => [
    ...(config.includes(`"libs/${lib}"`)
      ? []
      : [`libs/${lib}: not in release-please-config.json, so it never releases`]),
    ...(files.includes(`libs/${lib}/.gitignore`)
      ? []
      : [`libs/${lib}: needs a .gitignore with dist/ and node_modules/`]),
  ]);
};

const testsBesideTheirSource: Check = (files) =>
  files
    .filter(
      (file) => /^(apps|libs)\/.*\.test\.tsx?$/.test(file) && basename(dirname(file)) !== 'tests',
    )
    .map((file) => `${file}: a test lives in a tests/ folder beside its source`);

const backendFilesAreCamelCase: Check = (files) =>
  files
    .filter((file) => /^(apps\/(server|worker|cli)|libs\/[^/]+)\/src\/.*\.tsx?$/.test(file))
    .filter((file) => !/\/(tests?|generated|scripts)\//.test(file))
    .filter((file) => !/^[a-z][a-zA-Z0-9]*\.tsx?$/.test(basename(file)))
    .map(
      (file) => `${file}: file names are camelCase with no suffix; the folder says what they are`,
    );

const envKeys = (path: string): string[] =>
  [...read(path).matchAll(/^ {2,4}([A-Z][A-Z0-9_]+): /gm)].map((match) => match[1] ?? '');

// Set by the platform or the toolchain, never copied from an example file.
const PLATFORM_ENV = new Set(['NODE_ENV', 'RENDER']);

const envIsDocumented: Check = () =>
  ['server', 'worker'].flatMap((app) => {
    const example = read(`apps/${app}/.env.example`);
    return envKeys(`apps/${app}/src/env.ts`)
      .filter((key) => !PLATFORM_ENV.has(key) && !new RegExp(`\\b${key}\\b`).test(example))
      .map(
        (key) =>
          `apps/${app}/.env.example: ${key} is read by env.ts but not listed, with what it is for`,
      );
  });

const DOC = /\.md$/;
// Vendored skills are held byte-identical upstream; changelogs are generated.
const FOREIGN_DOC = /CHANGELOG\.md$|^\.claude\/skills\//;

const linksResolve: Check = (files) =>
  files
    .filter((file) => DOC.test(file) && !FOREIGN_DOC.test(file))
    .flatMap((file) => {
      const text = read(file).replace(/```[\s\S]*?```/g, '');
      return [...text.matchAll(/\]\((?!https?:|mailto:|#|<)([^)\s#]+)/g)]
        .map((match) => match[1] ?? '')
        .filter((link) => !existsSync(normalize(join(dirname(file), link))))
        .map((link) => `${file}: dead link ${link}`);
    });

const CODE = /\.(ts|tsx|cjs|mjs|sh|yml|json)$/;

const codeCitesLiveDocs: Check = (files) => {
  const adrs = new Set(files.flatMap((file) => /^docs\/adr\/(\d{4})-/.exec(file)?.[1] ?? []));
  return files
    .filter(
      (file) =>
        CODE.test(file) &&
        !GENERATED.test(file) &&
        !/^\.claude\/skills\/|lock|^libs\/db\/migrations/.test(file),
    )
    .flatMap((file) => {
      const text = read(file);
      const docs = [
        ...text.matchAll(
          /(?<![\w-])(\.claude\/(?:docs|rules)\/[\w./-]+\.md|(?<!\.claude\/)docs\/[\w./-]+\.md)\b/g,
        ),
      ]
        .map((match) => match[1] ?? '')
        .filter((doc) => !existsSync(doc));
      const missing = [...text.matchAll(/\bADR-(\d{4})\b/g)]
        .map((match) => match[1] ?? '')
        .filter((adr) => !adrs.has(adr))
        .map((adr) => `ADR-${adr}`);
      return [...new Set([...docs, ...missing])].map(
        (name) => `${file}: cites ${name}, which does not exist`,
      );
    });
};

const RULES_DIR = '.claude/rules/';

const rulesLoad: Check = (files) =>
  files
    .filter((file) => file.startsWith(RULES_DIR))
    .flatMap((file) => {
      const header = /^---\n([\s\S]*?)\n---/.exec(read(file))?.[1] ?? '';
      const globs = [...header.matchAll(/^\s+- '([^']+)'/gm)].map((match) => match[1] ?? '');
      if (globs.length === 0) return [`${file}: no paths: globs, so it loads into every session`];
      return globs
        .filter((glob) => !files.some((path) => matchesGlob(path, glob)))
        .map((glob) => `${file}: the glob '${glob}' matches no tracked file`);
    });

const mainRef = (): string | undefined => {
  try {
    return git('merge-base', 'origin/main', 'HEAD').trim();
  } catch {
    return undefined;
  }
};

const migrationsAreAppendOnly: Check = () => {
  const base = mainRef();
  if (!base) return [];
  return git(
    'diff',
    '--name-status',
    '--no-renames',
    '--diff-filter=MD',
    base,
    '--',
    'libs/db/migrations/*.sql',
  )
    .split('\n')
    .filter(Boolean)
    .map(
      (line) =>
        `${line.split('\t')[1]}: already on main, so production has run it. Write a follow-up migration.`,
    );
};

const CHECKS: Record<string, Check> = {
  noBarrels,
  libsAreReleased,
  testsBesideTheirSource,
  backendFilesAreCamelCase,
  envIsDocumented,
  linksResolve,
  codeCitesLiveDocs,
  rulesLoad,
  migrationsAreAppendOnly,
};

const tracked = (): string[] =>
  git('ls-files', '--cached', '--others', '--exclude-standard')
    .split('\n')
    .filter((file) => file !== '' && existsSync(file));

const main = (): void => {
  const files = tracked();
  const problems = Object.values(CHECKS).flatMap((check) => check(files));
  if (problems.length > 0) {
    process.stderr.write(`${problems.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(`${Object.keys(CHECKS).length} repo checks pass.\n`);
};

main();
