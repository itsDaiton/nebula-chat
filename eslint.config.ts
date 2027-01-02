import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';
import reactPlugin from 'eslint-plugin-react';
import hooksPlugin from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';
import nPlugin from 'eslint-plugin-n';
import promisePlugin from 'eslint-plugin-promise';
import prettierConfig from 'eslint-config-prettier';
import { nebulaPlugin } from './scripts/eslintPlugin.ts';

// ESLint's cache keys on a plugin's name and version, so an edited rule must read as a new version.
const nebula = {
  ...nebulaPlugin,
  meta: {
    name: 'nebula',
    version: createHash('sha256')
      .update(readFileSync(`${import.meta.dirname}/scripts/eslintPlugin.ts`))
      .digest('hex'),
  },
};

const NO_USE_STATE = {
  selector:
    "ImportDeclaration[source.value='react'] > ImportSpecifier[imported.name='useState'], CallExpression[callee.object.name='React'][callee.property.name='useState']",
  message:
    'No useState: client state lives in a Zustand store, form fields in react-hook-form (client-state rule).',
};

const NO_ZOD_VALUES = {
  selector: "ImportDeclaration[source.value='zod']:not([importKind='type'])",
  message:
    'No Zod values in components or hooks: the schema lives in utils/ and a component takes its type with `import type` (client-components rule).',
};

const NO_TYPE_ALIAS = {
  selector: 'TSTypeAliasDeclaration',
  message:
    "Declare types in the module's types/types.ts, not beside the code that uses them (client-components rule).",
};

const FORMATTING_MESSAGE =
  'Format through shared/utils/format/, on one locale (client-formatting rule).';

const NO_AD_HOC_FORMATTING = [
  {
    selector:
      "NewExpression[callee.object.name='Intl'][callee.property.name=/Format$/], CallExpression[callee.property.name=/^(toLocaleString|toLocaleDateString|toLocaleTimeString|toFixed)$/]",
    message: FORMATTING_MESSAGE,
  },
];

const ERROR_HANDLING = [
  {
    selector:
      'CallExpression[callee.property.name=/^(trace|debug|info|warn|error|fatal)$/] > ObjectExpression:first-child > Property[key.name="error"]',
    message:
      'Log an error under `err`, not `error`: Pino serializes only `err`, with its stack and cause.',
  },
  {
    selector:
      'CallExpression[callee.property.name=/^(trace|debug|info|warn|error|fatal)$/] > ObjectExpression:first-child > Property[key.value="error"]',
    message:
      'Log an error under `err`, not `error`: Pino serializes only `err`, with its stack and cause.',
  },
  {
    selector:
      "NewExpression[callee.name=/^(?!Error$).+Error$/] > MemberExpression[property.name='message'][object.name=/^(err|error|e|cause)$/]",
    message:
      "A caught error's message can name schema paths or framework internals: answer with ERROR_MESSAGE[code] and keep the original as `cause` (server-error-handling rule).",
  },
];

const NO_EFFECT = {
  selector:
    "ImportDeclaration[source.value='react'] > ImportSpecifier[imported.name=/^(useEffect|useLayoutEffect|createContext)$/], CallExpression[callee.object.name='React'][callee.property.name=/^(useEffect|useLayoutEffect|createContext)$/]",
  message:
    'No effect or context: derive in render, read a browser value with useSyncExternalStore, measure in a ref callback, invalidate where the write happens, share state through a store.',
};

const NO_USE_CLIENT = {
  selector: "ExpressionStatement[directive='use client']",
  message: 'This is a Vite SPA: drop the directive a shadcn file ships with.',
};

const NO_INLINE_TEXT = [
  {
    selector: 'JSXText[value=/[A-Za-z]{2,}/]',
    message: 'UI text lives in resources.ts.',
  },
  {
    selector:
      'JSXAttribute[name.name=/^(aria-label|placeholder|title|alt|label|description)$/] > Literal[value=/[A-Za-z]{2,}/]',
    message: 'UI text lives in resources.ts.',
  },
];

const NO_NATIVE_CONTROL = {
  selector:
    'JSXOpeningElement[name.name=/^(select|dialog)$/], JSXOpeningElement[name.name="input"] > JSXAttribute[name.name="type"][value.value=/^(date|time|datetime-local|checkbox|radio)$/]',
  message:
    'shadcn covers this control: `pnpm dlx shadcn@latest add <name>` into shared/components/ui/, then adapt it.',
};

const NO_RAW_STORE_WRITE = {
  selector:
    'CallExpression[callee.property.name="setState"][callee.object.name=/^use[A-Z].*Store$/]',
  message: 'Move a store through its own named actions, never a raw setState from outside.',
};

// Only the Transcript, which scales with Settings > Appearance, computes its own size.
const ARBITRARY_SIZE =
  '/(text-[[(](length:|[.0-9]|calc|clamp|min|max|var)|rounded(-[a-z]+)?-[[(]|[[](font-size|border-radius):)(?!.{0,20}--transcript-scale)/';

const NO_ARBITRARY_SIZE = {
  selector: `Literal[value=${ARBITRARY_SIZE}], TemplateElement[value.raw=${ARBITRARY_SIZE}]`,
  message:
    'Use the named scale in styles/globals.css: text-2xs to text-3xl, rounded-sm to rounded-xl or rounded-full (apps/client/AGENTS.md).',
};

const NO_FOCUSED_TESTS = {
  selector:
    'MemberExpression[object.name=/^(it|test|describe)$/][property.name=/^(only|skip|todo)$/]',
  message: 'Never skip, focus or park a test: fix it or delete it with the behavior it guards.',
};

const NO_MOCKED_SERVICE = {
  selector:
    'CallExpression[callee.object.name="vi"][callee.property.name=/^(mock|doMock)$/] > Literal[value=/^@server.+\\bservice$/]',
  message:
    'Mock the repository or the queue, the nearest boundary to an external system; a mocked service tests nothing.',
};

const NO_RAW_LIKE = {
  selector: 'TemplateLiteral > TemplateElement:first-child[value.raw=/^%$/]',
  message:
    'Build a search pattern with containsPattern (utils/query/search), which escapes %, _ and \\.',
};

const NO_PROCESS_ENV = {
  selector: 'MemberExpression[object.name="process"][property.name="env"]',
  message:
    'Declare the variable in env.ts and import `env`: it is parsed once and fails boot loudly.',
};

const NO_PREPROCESS = {
  selector: 'CallExpression[callee.object.name="z"][callee.property.name="preprocess"]',
  message: 'An optional setting that ships blank is blankAsUnset(schema) (env/blankAsUnset.ts).',
};

const BANNED_CLIENT_IMPORTS = [
  {
    name: '@/libs/api/generated/streams/streams',
    importNames: ['useReadReplyStream', 'readReplyStream'],
    message:
      'Only streaming/followStream.ts opens a reply stream; the generated hook goes through axios and buffers the body.',
  },
];

const NO_DOUBLE_CAST = {
  selector: 'TSAsExpression > TSAsExpression',
  message:
    'A double cast switches type checking off: narrow or parse the value, or disable this line with the reason (ADR-0043).',
};

const BACKEND_SYNTAX = [
  ...ERROR_HANDLING,
  NO_DOUBLE_CAST,
  NO_PROCESS_ENV,
  NO_PREPROCESS,
  NO_RAW_LIKE,
];

const CLIENT_SYNTAX = [
  NO_USE_STATE,
  NO_EFFECT,
  NO_USE_CLIENT,
  NO_DOUBLE_CAST,
  NO_FOCUSED_TESTS,
  NO_ARBITRARY_SIZE,
  ...NO_AD_HOC_FORMATTING,
];

// The mistakes agents make most: a branch the types rule out, a cast over an error, a union case left out (ADR-0043).
const AGENT_MISTAKES = {
  '@typescript-eslint/switch-exhaustiveness-check': [
    'error',
    { allowDefaultCaseForExhaustiveSwitch: false, considerDefaultExhaustiveForUnions: false },
  ],
  '@typescript-eslint/no-unnecessary-condition': 'error',
  '@typescript-eslint/no-unnecessary-type-assertion': 'error',
  '@typescript-eslint/no-unnecessary-type-conversion': 'error',
  '@typescript-eslint/no-unnecessary-type-arguments': 'error',
  '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-unsafe-argument': 'error',
  '@typescript-eslint/no-unsafe-assignment': 'error',
  '@typescript-eslint/no-unsafe-call': 'error',
  '@typescript-eslint/no-unsafe-member-access': 'error',
  '@typescript-eslint/no-unsafe-return': 'error',
  '@typescript-eslint/only-throw-error': 'error',
  '@typescript-eslint/prefer-optional-chain': 'error',
  // An empty string counts as unset where `||` is used on one.
  '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }],
  '@typescript-eslint/restrict-template-expressions': ['error', { allowNullish: false }],
  '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
  complexity: ['error', 10],
  'max-depth': ['error', 4],
  'no-else-return': 'error',
  'no-empty': 'error',
  'no-lonely-if': 'error',
  'no-nested-ternary': 'error',
  'no-useless-catch': 'error',
  'preserve-caught-error': 'error',
} as const;

export default [
  ...tseslint.configs['flat/recommended'],
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/node_modules/**',
      '**/.turbo/**',
      '**/coverage/**',
      'eslint.config.ts',
      'prettier.config.mts',
      '**/vite.config.*',
      '**/vitest.config.*',
      'apps/client/orval.config.*',
      'apps/cli/orval.config.*',
      'apps/cli/tsdown.config.*',
      'libs/db/migrations/**',
      'apps/client/src/libs/api/generated/**',
      'apps/client/src/routeTree.gen.ts',
      'apps/cli/src/api/generated/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      import: importPlugin,
      promise: promisePlugin,
      nebula,
    },
    rules: {
      'nebula/reasoned-disable': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error'],
      'no-undef': 'off',
      'no-console': 'warn',
      'no-debugger': 'error',
      'import/no-unresolved': 'off',
      'import/no-duplicates': 'error',
      'import/newline-after-import': 'error',
      'promise/always-return': 'warn',
      'promise/no-return-wrap': 'error',
      'promise/no-nesting': 'warn',
      'promise/no-new-statics': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      '@typescript-eslint/no-shadow': 'error',
      '@typescript-eslint/return-await': 'error',
      'no-param-reassign': 'error',
      'prefer-const': 'error',
      'prefer-template': 'error',
      'object-shorthand': 'error',
      'func-style': ['error', 'expression'],
      'arrow-body-style': ['error', 'as-needed'],
      ...prettierConfig.rules,
    },
  },
  {
    files: ['apps/client/**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './apps/client/tsconfig.app.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      react: reactPlugin,
      'react-hooks': hooksPlugin,
      '@typescript-eslint': tseslint,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^\.+\/`,
              message: 'Use @/ absolute path imports instead of relative paths.',
            },
          ],
          paths: BANNED_CLIENT_IMPORTS,
        },
      ],
      // Selectors, not `paths`: `import * as React` in the shadcn files would trip an importNames ban.
      'no-restricted-syntax': ['error', ...CLIENT_SYNTAX],
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/self-closing-comp': 'error',
      'react/jsx-no-useless-fragment': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['apps/client/src/**/*.{ts,tsx}'],
    ignores: [
      'apps/client/src/**/types/**',
      'apps/client/src/shared/components/ui/**',
      'apps/client/src/**/tests/**',
      'apps/client/src/test/**',
      // Orval's mutator contract names these two aliases; the router's type is inferred from its own factory.
      'apps/client/src/libs/api/client.ts',
      'apps/client/src/libs/api/streamClient.ts',
      'apps/client/src/routing/router.ts',
      // A form schema's helper types stay beside it: types.ts derives its form values from the schema.
      'apps/client/src/**/utils/*Schemas.ts',
    ],
    rules: {
      'no-restricted-syntax': ['error', ...CLIENT_SYNTAX, ...NO_INLINE_TEXT, NO_TYPE_ALIAS],
    },
  },
  {
    files: [
      'apps/client/src/**/components/**/*.{ts,tsx}',
      'apps/client/src/**/hooks/**/*.{ts,tsx}',
    ],
    ignores: ['apps/client/src/**/tests/**', 'apps/client/src/shared/components/ui/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...CLIENT_SYNTAX,
        ...NO_INLINE_TEXT,
        NO_TYPE_ALIAS,
        NO_ZOD_VALUES,
        NO_NATIVE_CONTROL,
        NO_RAW_STORE_WRITE,
      ],
      'nebula/one-component-per-file': 'error',
    },
  },
  {
    files: ['apps/client/src/**/*.{ts,tsx}'],
    ignores: ['**/tests/**', 'apps/client/src/test/**'],
    rules: {
      ...AGENT_MISTAKES,
      // TanStack Router navigates on a thrown `redirect()` or `notFound()`, neither of them an Error.
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: ['Redirect', 'NotFoundError'],
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/client/src/shared/utils/format/**', 'apps/client/**/tests/**'],
    rules: {
      'no-restricted-syntax': ['error', NO_USE_STATE, NO_FOCUSED_TESTS, NO_ARBITRARY_SIZE],
    },
  },
  {
    files: ['apps/{server,worker,cli}/**/*.{ts,js}', 'libs/*/**/*.{ts,tsx,js}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['apps/{server,worker}/**/*.{ts,js}'],
    plugins: { n: nPlugin },
    rules: {
      'n/no-unsupported-features/es-syntax': 'off',
      'n/no-missing-import': 'off',
      'no-var': 'error',
      'no-new-require': 'error',
      'n/no-deprecated-api': 'warn',
    },
  },
  {
    files: ['apps/server/**/*.{ts,js}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^\.+\/`,
              message: 'Use @server/ absolute path imports instead of relative paths.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/worker/**/*.{ts,js}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^\.+\/`,
              message: 'Use @worker/ absolute path imports instead of relative paths.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/cli/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^\.+\/`,
              message: 'Use @cli/ absolute path imports instead of relative paths.',
            },
          ],
        },
      ],
    },
  },
  {
    // Operator-facing CLI entry points: their stdout is the interface. A
    // migration step that prints nothing is precisely the failure mode these
    // scripts exist to replace.
    files: [
      'libs/db/src/migrate.ts',
      'libs/db/src/baseline.ts',
      'libs/db/src/runMigrationScript.ts',
    ],
    rules: {
      'no-console': 'off',
    },
  },
  {
    // docs/logging.md: an error is logged under `err`, never `error`. Pino's
    // error serializer runs only for `err`, so `{ error }` loses the stack and
    // the cause — and `{ error: err.message }` throws them away on purpose.
    files: [
      'apps/server/**/*.{ts,js}',
      'apps/worker/**/*.{ts,js}',
      'libs/{auth,contracts,db,errors,otel,redis}/**/*.{ts,tsx,js}',
    ],
    rules: {
      'no-restricted-syntax': ['error', ...ERROR_HANDLING, NO_FOCUSED_TESTS, NO_MOCKED_SERVICE],
    },
  },
  {
    files: ['apps/{server,worker,cli}/src/**/*.ts', 'libs/*/src/**/*.ts'],
    ignores: ['**/tests/**', '**/src/test/**', '**/generated/**'],
    rules: {
      ...AGENT_MISTAKES,
      'no-restricted-syntax': ['error', ...BACKEND_SYNTAX],
    },
  },
  {
    // shadcn-style families, one per file like those in `ui/`.
    files: [
      'apps/client/src/modules/chat/components/{message/MarkdownContent,composer/PromptInput}.tsx',
    ],
    rules: { 'nebula/one-component-per-file': 'off' },
  },
  {
    // Where the environment enters: everything else is handed a parsed value.
    files: [
      'apps/*/src/{env,bin}.ts',
      'apps/server/src/env/**',
      'apps/server/src/utils/query/repeated.ts',
      'libs/db/src/migrationConfig.ts',
    ],
    ignores: ['**/tests/**'],
    rules: {
      'no-restricted-syntax': ['error', ...ERROR_HANDLING, NO_DOUBLE_CAST, NO_RAW_LIKE],
    },
  },
  {
    files: ['apps/**/*.{ts,tsx}', 'libs/**/*.{ts,tsx}', 'scripts/**/*.ts'],
    ignores: ['**/tests/**', '**/test/**', '**/*.config.*'],
    plugins: { nebula },
    rules: { 'nebula/comment-budget': 'error' },
  },
  {
    files: ['scripts/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.scripts.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['scripts/**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
];
