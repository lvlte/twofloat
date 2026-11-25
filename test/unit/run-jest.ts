#!/usr/bin/env node

/**
 * @file Run unit tests against the given build target (or src).
 *
 * The target is determined by the `TEST_TARGET` environment variable and must
 * be one of 'esm', 'cjs', 'umd', or 'src' (default).
 *
 * CLI flag: `--target=<esm|cjs|umd|src>`
 */

import { spawnSync } from 'node:child_process';
import { parseArgs, styleText } from 'node:util';

import { targetMapper, isValidTarget } from '../target-map.js';

const args = process.argv.slice(2);
const { values } = parseArgs({
  args,
  strict: false,
  options: {
    target: {
      type: 'string',
      default: process.env.TEST_TARGET ?? 'src',
    },
  },
});

const { target } = values;
if (!isValidTarget(target)) {
  const targets = Object.keys(targetMapper).join(', ');
  throw new RangeError(`Invalid test target '${target}', must be one of ${targets}.`);
}

const jestBin = './node_modules/jest/bin/jest.js';
const nodeArgs = target === 'esm'
  // required by jest to run in native ESM mode
  ? ['--experimental-vm-modules', '--disable-warning=ExperimentalWarning']
  : [];

args.push(target === 'src' ? '--verbose' : '--no-cache');

const title = styleText('yellow', 'Unit Tests');
const starget = styleText('cyan', `[${target.toUpperCase()}]`);
console.log(title, starget, '\n');

const result = spawnSync(process.execPath, [...nodeArgs, jestBin, ...args], {
  stdio: 'inherit',
  env: { ...process.env, TEST_TARGET: target },
});

process.exit(result.status ?? 1);
