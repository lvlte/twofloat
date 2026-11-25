import { createDefaultEsmPreset, type JestConfigWithTsJest } from 'ts-jest';
import { targetMapper, isValidTarget } from './test/target-map.ts'; // eslint-disable-line n/file-extension-in-import

const target = (process.env.TEST_TARGET ?? 'src').toLowerCase();

if (!isValidTarget(target)) {
  const targets = Object.keys(targetMapper).join(', ');
  throw new RangeError(`Invalid test target '${target}', must be one of ${targets}.`);
}

export default {
  ...createDefaultEsmPreset({
    tsconfig: 'tsconfig-jest.json',
  }),
  transformIgnorePatterns: ['/node_modules/', '/dist/'],
  moduleNameMapper: {
    ...targetMapper[target],
    '(.+)\\.js': '$1',
  },
} satisfies JestConfigWithTsJest;
