/**
 * target->index map for node resolve/load hooks
 */
export const targetMap = {
  esm: './dist/esm/index.js',
  cjs: './dist/cjs/index.js',
  umd: './dist/umd/twofloat.min.js',
  src: './src/index.ts',
} as const;

const index = String.raw`^(\.\./)+src(?:/index)?(?:\.js)?$`;

/**
 * target->moduleNameMapper map for jest
 */
export const targetMapper = {
  esm: { [index]: '<rootDir>/dist/esm/index.js' },
  cjs: { [index]: '<rootDir>/dist/cjs/index.js' },
  umd: { [index]: '<rootDir>/dist/umd/twofloat.min.js' },
  src: {},
} as const;

type ValidTarget = keyof typeof targetMap;
export const isValidTarget = (t: unknown): t is ValidTarget => Object.hasOwn(targetMap, t as PropertyKey);
