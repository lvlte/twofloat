/**
 * @file Pre-test for the well known EFTs and algorithms
 *
 * Generates inputs and collect outputs for each algorithm then export the whole
 * as JSON so we can import it and do proper tests in Julia using BigFloat.
 *
 * Derived algorithms that are just specialization of those ones are tested
 * separately).
 */

import { writeFileSync } from 'node:fs';
import { styleText } from 'node:util';
import path from 'node:path';

import { exponent, FLOAT64_MIN } from '@lvlte/ulp';
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus';

import {
  normalize as _normalize,
  split,
  twoSum,
  twoProd,
} from '../../../src/index.js';

import {
  DWPlusFP,
  AccurateDWPlusDW,
  DWTimesFP1,
  DWTimesDW1,
  DWDivFP3,
  DWDivDW2,
} from '../../../src/base/algorithms.js';

import {
  type FnSig,
  type FnBySigOpt,
  type UnionToIntersection,
  randomFn,
  pairsInRange,
  signCombinations,
  E_SPLIT_MAX,
  collectOutputs,
  initArgsList,
} from '../../utils.js';

const timestamp = performance.now();

// Wrap normalize so it is tested with the |x| ≥ |y| condition satisfied
const normalize: typeof _normalize = (x, y) => Math.abs(x) >= Math.abs(y)
  ? _normalize(x, y)
  : _normalize(y, x);

// Functions to test grouped by signature
const fnBySig = {
  op1: { split },
  op11: { normalize, twoSum, twoProd },
  op21: { DWPlusFP, DWTimesFP1, DWDivFP3 },
  op22: { AccurateDWPlusDW, DWTimesDW1, DWDivDW2 },
} satisfies FnBySigOpt;

type FnBySig = typeof fnBySig;
type TestedFunctions = UnionToIntersection<FnBySig[keyof FnBySig]>;
type FnName = keyof TestedFunctions;
type ArgsListBySig = {[K in keyof FnBySig]: Array<Parameters<FnSig[K]>> };
type FnOutputList = {[K in FnName]: Array<ReturnType<TestedFunctions[K]>> };

// Pseudo-random number generator
const rng = xoroshiro128plus(5678);
const random = randomFn(rng, true);

// Lists of arguments (grouped by FnSig) to pass to the TestedFunctions
const argsList = initArgsList<ArgsListBySig>(fnBySig);

// Exponent range for the generated numbers (roughly the largest window for
// which the error bounds can be checked properly since they assume no overflow
// /underflow occurs during calculations).
const e_shift = 0; // decrease to shift the window towards subnormals
const emin = Math.floor(exponent(FLOAT64_MIN)/2) + e_shift;
const emax = Math.min(0, emin) + E_SPLIT_MAX;

// Fill argsList with number combinations in the domain [±2^emin, ±2^emax]
for (const [e1, e2] of pairsInRange(emin, emax, 7)) {
  for (const [s1, s2] of signCombinations) {
    const w = random(e1, s1);
    const x = random(e1, s1);
    const y = random(e2, s2);
    const z = random(e2, s2);

    const wx = normalize(w, x);
    const yz = normalize(y, z);

    if ([w, x, y, z, ...wx, ...yz].some(v => !Number.isFinite(v))) {
      continue;
    }

    argsList['op1'].push([x]);
    argsList['op11'].push([x, y]);
    argsList['op21'].push([wx, z]);
    argsList['op22'].push([wx, yz]);
  }
}

// Produce the list of outputs keyed by function
const fnOutput = collectOutputs<FnOutputList>(fnBySig, argsList);
const testset = { argsList, fnOutput };

// Export as JSON
const testsetJSON = JSON.stringify(testset);
const { filename, dirname } = import.meta;
const basename = path.basename(filename, path.extname(filename));
writeFileSync(path.join(dirname, 'output', `${basename}.json`), testsetJSON, 'utf8');

const duration = Math.round(performance.now() - timestamp);
const check = styleText('green', '✓');
const testfile = styleText('cyan', basename);
const time = styleText('gray', `(${duration} ms)`);
console.log(check, testfile, time);
