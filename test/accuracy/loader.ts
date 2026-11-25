#!/usr/bin/env node

/**
 * @file Register resolve/load hooks in order to run the accuracy tests prerun
 * against a specific build target (or src).
 *
 * Module resolution and loading behavior is determined by the `TEST_TARGET`
 * environment variable: must be one of 'esm', 'cjs', 'umd', or 'src' (default).
 *
 * CLI flag: `--target=<esm|cjs|umd|src>`
 */

import { createRequire, registerHooks, type LoadHookSync, type ResolveHookSync } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, styleText } from 'node:util';
import path from 'node:path';

import { targetMap, isValidTarget } from '../target-map.js';

const { values } = parseArgs({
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
  const targets = Object.keys(targetMap).join(', ');
  throw new RangeError(`Invalid test target '${target}', must be one of ${targets}.`);
}

process.env.TEST_TARGET = target;
const targetFile = targetMap[target];
const srcFile = targetMap['src'];

const title = styleText('yellow', 'Accuracy Tests (prerun)');
const starget = styleText('cyan', `[${target.toUpperCase()}]`);
console.log(title, starget, '\n');

if (target !== 'src') {
  const targetPath = path.resolve(targetFile);
  const targetUrl = pathToFileURL(targetPath).href;
  const srcTsUrl = pathToFileURL(path.resolve(srcFile)).href;
  const srcJsUrl = pathToFileURL(path.resolve('./src/index.js')).href;

  const resolve: ResolveHookSync = (specifier, context, nextResolve) => {
    if (context.parentURL && (specifier.endsWith('/src/index.js') || specifier.endsWith('/src/index.ts'))) {
      const candidateUrl = new URL(specifier, context.parentURL).href;
      if (candidateUrl === srcTsUrl || candidateUrl === srcJsUrl) {
        return { url: targetUrl, shortCircuit: true };
      }
    }

    return nextResolve(specifier, context);
  };

  // For UMD bundle, dynamically expose all runtime keys as ESM named exports.
  const load: LoadHookSync = (url, context, nextLoad) => {
    if (url === targetUrl && target === 'umd') {
      const require = createRequire(import.meta.url);
      const mod = require(fileURLToPath(url)) as Record<string, unknown>;
      const keys = Object.keys(mod).filter(k => k !== 'default');

      const source = [
        `import { createRequire } from 'node:module';`,
        `const require = createRequire(${JSON.stringify(import.meta.url)});`,
        `const mod = require(${JSON.stringify(targetPath)});`,
        'export default mod;',
        ...keys.map(k => `export const ${k} = mod[${JSON.stringify(k)}];`),
      ].join('\n');

      return {
        format: 'module',
        source,
        shortCircuit: true,
      };
    }

    return nextLoad(url, context);
  };

  registerHooks({ resolve, load });
}
