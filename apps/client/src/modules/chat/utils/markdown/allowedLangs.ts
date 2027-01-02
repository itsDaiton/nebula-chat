import type { AllowedLanguage } from '@/modules/chat/types/types';

/** Every name a code block may highlight as. Each grammar is its own chunk, fetched by `load`. */
export const allowedLangs: AllowedLanguage[] = [
  { names: ['typescript', 'ts', 'cts', 'mts'], load: () => import('shiki/langs/typescript.mjs') },
  { names: ['javascript', 'js', 'cjs', 'mjs'], load: () => import('shiki/langs/javascript.mjs') },
  { names: ['python', 'py'], load: () => import('shiki/langs/python.mjs') },
  { names: ['java'], load: () => import('shiki/langs/java.mjs') },
  { names: ['tsx'], load: () => import('shiki/langs/tsx.mjs') },
  { names: ['jsx'], load: () => import('shiki/langs/jsx.mjs') },
  {
    names: ['shellscript', 'bash', 'sh', 'shell', 'zsh'],
    load: () => import('shiki/langs/shellscript.mjs'),
  },
  { names: ['json'], load: () => import('shiki/langs/json.mjs') },
  { names: ['jsonc'], load: () => import('shiki/langs/jsonc.mjs') },
  { names: ['html'], load: () => import('shiki/langs/html.mjs') },
  { names: ['css'], load: () => import('shiki/langs/css.mjs') },
  { names: ['sql'], load: () => import('shiki/langs/sql.mjs') },
  { names: ['yaml', 'yml'], load: () => import('shiki/langs/yaml.mjs') },
  {
    names: ['markdown', 'md'],
    load: () => import('shiki/langs/markdown.mjs'),
    embeds: /`{3}|~{3}|^-{3}/,
  },
  { names: ['go'], load: () => import('shiki/langs/go.mjs') },
  { names: ['rust', 'rs'], load: () => import('shiki/langs/rust.mjs') },
  { names: ['cpp', 'c++'], load: () => import('shiki/langs/cpp.mjs') },
  { names: ['c'], load: () => import('shiki/langs/c.mjs') },
  { names: ['csharp', 'c#', 'cs'], load: () => import('shiki/langs/csharp.mjs') },
  { names: ['php'], load: () => import('shiki/langs/php.mjs') },
  { names: ['ruby', 'rb'], load: () => import('shiki/langs/ruby.mjs') },
  { names: ['xml'], load: () => import('shiki/langs/xml.mjs') },
  { names: ['graphql', 'gql'], load: () => import('shiki/langs/graphql.mjs') },
  { names: ['lua'], load: () => import('shiki/langs/lua.mjs') },
  { names: ['haml'], load: () => import('shiki/langs/haml.mjs'), embeds: /./ },
  { names: ['glsl'], load: () => import('shiki/langs/glsl.mjs') },
  { names: ['regexp', 'regex'], load: () => import('shiki/langs/regexp.mjs') },
];
