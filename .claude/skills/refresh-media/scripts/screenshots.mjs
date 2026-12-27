// Seeds one finished sample Run into the local database, then takes the README screenshots of it.
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// `require` finds a globally installed Playwright through NODE_PATH; `import` does not.
const { chromium } = createRequire(import.meta.url)('playwright');

const API = 'http://localhost:3000';
const APP = 'http://localhost:5173';
const EMAIL = 'ada@example.com';
const PASSWORD = randomBytes(18).toString('base64url');

const { Client } = createRequire(resolve('libs/db/package.json'))('pg');

const QUESTION =
  'Should a small SaaS run its job queue on Postgres or Redis? We send about 50k jobs a day.';
const LANGUAGE = {
  language: 'English',
  englishRestatement:
    'Which store should back the job queue of a small SaaS that sends about 50,000 jobs a day?',
};
const ANSWER = `**Start with Postgres.** 50,000 jobs a day is under one per second on average, far below what a single table can handle, and you already run and back up the database.

### Why Postgres first
- **One transaction.** The job is saved together with the order or user it belongs to, so neither can exist without the other.
- **Less to operate.** No second datastore to secure, monitor and restore.
- **Safe workers.** \`FOR UPDATE SKIP LOCKED\` lets several workers pull jobs without taking the same one.

### When Redis earns its place
| Signal | Why it matters |
| --- | --- |
| Thousands of jobs per second | Row churn and vacuum start to cost you |
| Sub-second fan-out or rate limits | Redis has the data structures for it |

Keep the queue behind a small interface and moving later stays cheap.`;
const OLDER_SESSIONS = [
  ['Explain vector clocks simply', 0.1],
  ['Rewrite my release notes', 0.2],
  ['TypeScript narrowing tips', 2],
  ['Plan a weekend in Brno', 3],
  ['Compare SSE and WebSockets', 4],
];
// A delegate nests below the latest Orchestrator turn; times are seconds into the Run.
const STEPS = [
  { turn: 0, phase: 'intake', name: 'language', from: 0.2, to: 1.1, tokens: 310, result: LANGUAGE },
  { turn: 1, phase: 'orchestrator', name: 'orchestrator', from: 1.2, to: 4.6, tokens: 2140 },
  { turn: 1, phase: 'delegate', name: 'researcher', from: 4.7, to: 12.9, tokens: 7420, result: 'Found throughput notes.' },
  { turn: 1, phase: 'delegate', name: 'analyst', from: 4.6, to: 11.1, tokens: 3980, result: '50k a day is 0.6 jobs per second.' },
  { turn: 2, phase: 'orchestrator', name: 'orchestrator', from: 13, to: 16.1, tokens: 2460 },
  { turn: 2, phase: 'delegate', name: 'critic', from: 16.2, to: 21.5, tokens: 2870, result: 'Name the point where Redis wins.' },
  { turn: 3, phase: 'output', name: 'output', from: 21.7, to: 31.3, tokens: 2660 },
];

const stepPayload = ({ phase, name, result }) => {
  const base = {
    model: name === 'language' ? 'gpt-6-luna' : 'gpt-6.1-terra',
    parameters: {},
    system: 'System prompt',
  };
  return {
    intake: [{ ...base, human: QUESTION }, result],
    orchestrator: [
      { ...base, messages: [{ type: 'human', content: QUESTION }] },
      { content: '', toolCalls: [] },
    ],
    delegate: [{ ...base, toolCallId: 'sample', task: QUESTION }, { result }],
    output: [{ ...base, human: QUESTION }, { answer: ANSWER }],
  }[phase];
};

const localDatabaseUrl = () => {
  const url = /^DATABASE_URL=(.*)$/m.exec(readFileSync('apps/server/.env', 'utf8'))?.[1] ?? '';
  if (!['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
    throw new Error('DATABASE_URL is not on localhost; refusing to seed it.');
  }
  return url;
};

const hashPassword = async (password) => {
  const auth = createRequire(resolve('libs/auth/package.json'));
  const { hashPassword: hash } = await import(auth.resolve('better-auth/crypto'));
  return hash(password);
};

const seed = async () => {
  const db = new Client(localDatabaseUrl());
  await db.connect();
  const insert = (table, row) => {
    const keys = Object.keys(row);
    return db.query(
      `insert into ${table} (${keys.join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')})`,
      Object.values(row),
    );
  };
  const start = Date.now() - 60_000;
  const at = (seconds) => new Date(start + seconds * 1000);
  const [userId, sessionId, questionId, runId] = [0, 0, 0, 0].map(() => randomUUID());

  await db.query('delete from users where email = $1', [EMAIL]);
  await insert('users', { id: userId, name: 'Ada', email: EMAIL, email_verified: true });
  await insert('account', {
    account_id: userId,
    provider_id: 'credential',
    user_id: userId,
    password: await hashPassword(PASSWORD),
  });
  for (const [title, daysAgo] of OLDER_SESSIONS) {
    const time = new Date(Date.now() - daysAgo * 86_400_000);
    await insert('sessions', { user_id: userId, title, created_at: time, updated_at: time });
  }

  await insert('sessions', {
    id: sessionId,
    user_id: userId,
    title: 'Job queue: Postgres or Redis?',
    reply_mode: 'run',
    created_at: at(0),
    updated_at: at(0),
  });
  await insert('messages', {
    id: questionId,
    session_id: sessionId,
    role: 'user',
    content: QUESTION,
    token_count: 24,
    created_at: at(0),
  });
  await insert('runs', {
    id: runId,
    user_id: userId,
    session_id: sessionId,
    message_id: questionId,
    status: 'completed',
    brief: { language: LANGUAGE, session: null, missing: [], skipped: ['session'] },
    tokens_used: STEPS.reduce((sum, step) => sum + step.tokens, 0),
    token_budget: 60_000,
    created_at: at(0),
    started_at: at(0),
    finished_at: at(31.4),
  });
  await insert('messages', {
    session_id: sessionId,
    role: 'assistant',
    content: ANSWER,
    token_count: 236,
    run_id: runId,
    created_at: at(31.4),
  });

  let orchestratorId = null;
  for (const step of STEPS) {
    const id = randomUUID();
    const [input, output] = stepPayload(step);
    await insert('steps', {
      id,
      run_id: runId,
      turn: step.turn,
      phase: step.phase,
      name: step.name,
      parent_step_id: step.phase === 'delegate' ? orchestratorId : null,
      input: JSON.stringify(input),
      output: JSON.stringify(output),
      tokens: step.tokens,
      status: 'completed',
      started_at: at(step.from),
      finished_at: at(step.to),
    });
    await insert('model_calls', {
      idempotency_key: id,
      user_id: userId,
      session_id: sessionId,
      run_id: runId,
      step_id: id,
      agent: step.name,
      provider: 'openai',
      model: input.model,
      input_tokens: Math.round(step.tokens * 0.8),
      output_tokens: Math.round(step.tokens * 0.2),
      cost_usd: step.tokens * 2e-6,
      duration_ms: Math.round((step.to - step.from) * 1000),
      outcome: 'completed',
      created_at: at(step.to),
    });
    if (step.phase === 'orchestrator') orchestratorId = id;
  }

  await db.end();
  return sessionId;
};

const shoot = async (sessionId) => {
  const browser = await chromium.launch();
  await Promise.all(
    ['dark', 'light'].map(async (theme) => {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
        colorScheme: theme,
      });
      const signIn = await context.request.post(`${API}/api/auth/sign-in/email`, {
        data: { email: EMAIL, password: PASSWORD },
        headers: { Origin: APP },
      });
      if (!signIn.ok()) throw new Error(`Sign-in failed: ${signIn.status()}`);

      const page = await context.newPage();
      await page.goto(`${APP}/s/${sessionId}`);
      await page.getByText('moving later stays cheap').waitFor();
      // The Inspector starts closed.
      await page.keyboard.press('Control+i');
      await page.getByText('Writing the answer').first().waitFor();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `media/run-${theme}.png` });
    }),
  );
  await browser.close();
};

const main = async () => shoot(await seed());

await main();
