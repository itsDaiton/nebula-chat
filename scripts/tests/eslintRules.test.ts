import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ESLint } from 'eslint';

// Real paths, so each case runs under the config block, tsconfig and exemptions that file really gets.
const COMPONENT = 'apps/client/src/modules/chat/components/thread/ChatContainer.tsx';
const HOOK = 'apps/client/src/modules/chat/hooks/session/useChatStream.ts';
const CLIENT_TEST = 'apps/client/src/modules/chat/streaming/errors/tests/send.test.ts';
const SERVICE = 'apps/server/src/modules/session/session.service.ts';
const SERVER_TEST = 'apps/server/src/modules/session/tests/session.routes.test.ts';
const WORKER = 'apps/worker/src/runs/settleRun.ts';
const ENV = 'apps/server/src/env.ts';

type Case = { name: string; file: string; bad: string; says: RegExp; good?: string };

const CASES: Case[] = [
  {
    name: 'a three-line comment',
    file: SERVICE,
    bad: '// one\n// two\n// three\nexport const a = 1;\n',
    says: /3-line comment/,
    good: '// one\n// two\nexport const a = 1;\n',
  },
  {
    name: 'a three-line block comment',
    file: SERVICE,
    bad: '/**\n * one\n * two\n * three\n */\nexport const a = 1;\n',
    says: /3-line comment/,
  },
  {
    name: 'a disable with no reason',
    file: SERVICE,
    bad: '// eslint-disable-next-line no-console\nconsole.log(1);\n',
    says: /Say why the rule is off/,
    good: '// eslint-disable-next-line no-console -- a CLI banner\nconsole.log(1);\n',
  },
  {
    name: 'a second component in a file',
    file: COMPONENT,
    bad: 'const Row = () => <br />;\nexport const Rows = () => <Row />;\n',
    says: /Rows is a second component/,
    good: 'export const Rows = () => <br />;\n',
  },
  {
    name: 'useEffect',
    file: HOOK,
    bad: "import { useEffect } from 'react';\nexport const useA = () => useEffect(() => undefined, []);\n",
    says: /No effect or context/,
    good: "import { useMemo } from 'react';\nexport const useA = () => useMemo(() => 1, []);\n",
  },
  {
    name: 'a React context',
    file: HOOK,
    bad: "import { createContext } from 'react';\nexport const A = createContext(1);\n",
    says: /No effect or context/,
  },
  {
    name: 'use client',
    file: COMPONENT,
    bad: "'use client';\nexport const A = () => <br />;\n",
    says: /Vite SPA/,
  },
  {
    name: 'text written in JSX',
    file: COMPONENT,
    bad: 'export const A = () => <p>Hello there</p>;\n',
    says: /resources\.ts/,
    good: 'export const A = () => <p>·</p>;\n',
  },
  {
    name: 'an accessible name written in JSX',
    file: COMPONENT,
    bad: 'export const A = () => <button aria-label="Close" />;\n',
    says: /resources\.ts/,
  },
  {
    name: 'a native select',
    file: COMPONENT,
    bad: 'export const A = () => <select />;\n',
    says: /shadcn covers this control/,
  },
  {
    name: 'a native date input',
    file: COMPONENT,
    bad: 'export const A = () => <input type="date" />;\n',
    says: /shadcn covers this control/,
    good: 'export const A = () => <input type="file" />;\n',
  },
  {
    name: 'a raw store write',
    file: HOOK,
    bad: "import { useChatStore } from '@/modules/chat/stores/useChatStore';\nexport const a = () => useChatStore.setState({});\n",
    says: /named actions/,
  },
  {
    name: 'the buffering stream hook',
    file: HOOK,
    bad: "import { useReadReplyStream } from '@/libs/api/generated/streams/streams';\nexport const a = useReadReplyStream;\n",
    says: /followStream\.ts/,
  },
  {
    name: 'a focused client test',
    file: CLIENT_TEST,
    bad: "import { it } from 'vitest';\nit.only('a', () => undefined);\n",
    says: /Never skip, focus or park/,
  },
  {
    name: 'a skipped server test',
    file: SERVER_TEST,
    bad: "import { describe } from 'vitest';\ndescribe.skip('a', () => undefined);\n",
    says: /Never skip, focus or park/,
  },
  {
    name: 'a mocked service',
    file: SERVER_TEST,
    bad: "import { vi } from 'vitest';\nvi.mock('@server/modules/session/session.service');\n",
    says: /mocked service tests nothing/,
    good: "import { vi } from 'vitest';\nvi.mock('@server/modules/session/session.repository');\n",
  },
  {
    name: 'a search pattern built by hand',
    file: SERVICE,
    bad: 'export const like = (text: string) => `%${text}%`;\n',
    says: /containsPattern/,
  },
  {
    name: 'process.env outside env.ts',
    file: WORKER,
    bad: 'export const url = process.env.DATABASE_URL;\n',
    says: /Declare the variable in env\.ts/,
  },
  {
    name: 'z.preprocess',
    file: SERVICE,
    bad: "import { z } from 'zod';\nexport const a = z.preprocess((value) => value, z.string());\n",
    says: /blankAsUnset/,
  },
];

// With CI set, typescript-eslint assumes one run over the files on disk and misreads the snippets linted here.
process.env.TSESTREE_SINGLE_RUN = 'false';
const eslint = new ESLint();

const messages = async (code: string, file: string): Promise<string> => {
  const [result] = await eslint.lintText(code, { filePath: file });
  return (result?.messages ?? []).map(({ message }) => message).join('\n');
};

for (const { name, file, bad, says, good } of CASES) {
  test(`lint refuses ${name}`, async () => {
    assert.match(await messages(bad, file), says);
    if (good !== undefined) assert.doesNotMatch(await messages(good, file), says);
  });
}

test('env.ts may read process.env', async () => {
  assert.doesNotMatch(await messages('export const a = process.env;\n', ENV), /env\.ts/);
});
