import type { LevelWithSilent } from 'pino';

/** Per-component levels, keyed by `nebula.component` name. */
export type LevelOverrides = Readonly<Record<string, LevelWithSilent>>;

const LEVEL_OVERRIDES = Symbol('nebula.levelOverrides');

type WithOverrides = { [LEVEL_OVERRIDES]?: LevelOverrides };

/** Kept on the root logger: Pino builds a child with `Object.create(parent)`, so the whole chain inherits it. */
export const attachLevelOverrides = (root: object, overrides: LevelOverrides): void => {
  (root as WithOverrides)[LEVEL_OVERRIDES] = overrides;
};

export const levelOverridesOf = (logger: object): LevelOverrides =>
  (logger as WithOverrides)[LEVEL_OVERRIDES] ?? {};
