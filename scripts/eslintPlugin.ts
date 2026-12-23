import type { Rule, SourceCode } from 'eslint';

// Read off ESLint's own types: `@types/estree` is not a root dependency.
type Comment = ReturnType<SourceCode['getAllComments']>[number];
type Program = SourceCode['ast'];
type VariableDeclarator = Extract<
  Program['body'][number],
  { type: 'VariableDeclaration' }
>['declarations'][number];

const TOOL_COMMENT = /eslint|@ts-|prettier/;

const proseLines = (value: string): number =>
  value
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s*/, '').trim())
    .filter((line) => line !== '' && !line.startsWith('@')).length;

const standsAlone = (source: SourceCode, { loc }: Comment): boolean =>
  loc != null && (source.lines[loc.start.line - 1] ?? '').slice(0, loc.start.column).trim() === '';

// Consecutive `//` lines read as one comment, so they share one budget.
const lineCommentRuns = (source: SourceCode): Comment[][] => {
  const runs: Comment[][] = [];
  for (const comment of source.getAllComments()) {
    if (comment.type !== 'Line' || TOOL_COMMENT.test(comment.value)) continue;
    if (!standsAlone(source, comment)) continue;
    const run = runs.at(-1);
    if (run && run.at(-1)?.loc?.end.line === (comment.loc?.start.line ?? 0) - 1) run.push(comment);
    else runs.push([comment]);
  }
  return runs;
};

const commentBudget: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      long: '{{count}}-line comment: one line, two at most, and only the why. History goes in the commit, cross-file rationale in an ADR.',
    },
  },
  create: (context) => ({
    Program: () => {
      const { sourceCode } = context;
      const report = (comment: Comment | undefined, count: number): void => {
        if (comment?.loc && count > 2) {
          context.report({ loc: comment.loc, messageId: 'long', data: { count: String(count) } });
        }
      };
      for (const comment of sourceCode.getAllComments()) {
        if (comment.type === 'Block') report(comment, proseLines(comment.value));
      }
      for (const run of lineCommentRuns(sourceCode)) report(run[0], run.length);
    },
  }),
};

const reasonedDisable: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { bare: 'Say why the rule is off: `eslint-disable-next-line <rule> -- <reason>`.' },
  },
  create: (context) => ({
    Program: () => {
      for (const { loc, value } of context.sourceCode.getAllComments()) {
        if (loc && /^\s*eslint-disable/.test(value) && !/\s--\s+\S/.test(value)) {
          context.report({ loc, messageId: 'bare' });
        }
      }
    },
  }),
};

const topLevelDeclarations = ({ body }: Program): VariableDeclarator[] =>
  body.flatMap((statement) => {
    const node = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    return node?.type === 'VariableDeclaration' ? node.declarations : [];
  });

// `react/no-multi-comp` crashes on ESLint 10, so this counts PascalCase arrow functions that hold JSX.
const oneComponentPerFile: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { second: '{{name}} is a second component in this file: give it a file of its own.' },
  },
  create: (context) => ({
    'Program:exit': (program: Program) => {
      const components = topLevelDeclarations(program).flatMap(({ id, init }) =>
        id.type === 'Identifier' &&
        /^[A-Z][a-z]/.test(id.name) &&
        init?.type === 'ArrowFunctionExpression' &&
        /<\/|\/>/.test(context.sourceCode.getText(init))
          ? [id]
          : [],
      );
      for (const id of components.slice(1)) {
        context.report({ node: id, messageId: 'second', data: { name: id.name } });
      }
    },
  }),
};

export const nebulaPlugin = {
  rules: {
    'comment-budget': commentBudget,
    'reasoned-disable': reasonedDisable,
    'one-component-per-file': oneComponentPerFile,
  },
};
