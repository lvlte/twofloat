/**
 * @file Pre-test - Basic Arithmetic Functions
 */

import { writeFileSync } from 'node:fs';
import { styleText } from 'node:util';
import path from 'node:path';

import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus';
import { exponent, FLOAT64_MIN } from '@lvlte/ulp';

import {
  type FnSig,
  type FnBySigOpt,
  type UnionToIntersection,
  randomFn,
  pairsInRange,
  signCombinations,
  E_SPLIT_MAX,
  initArgsList,
  collectOutputs,
} from '../../utils.js';

import {
  type f64,
  type TwoF64,
  normalize as _normalize,
  fast2Diff as _fast2Diff,
  split,
  add11,
  add21,
  add22,
  mul11,
  mul22,
  mul21,
  sub11,
  sub12,
  sub21,
  sub22,
  div11,
  div12,
  div21,
  div22,
  inv1,
  inv2,
  sum1,
  prod1,
  sum2,
  prod2,
} from '../../../src/index.js';

const timestamp = performance.now();

// Wrap normalize/fast2Diff so it is tested with the |x| ≥ |y| condition satisfied
const normalize: typeof _normalize = (x, y) => Math.abs(x) >= Math.abs(y)
  ? _normalize(x, y)
  : _normalize(y, x);
const fast2Diff: typeof _fast2Diff = (x, y) => Math.abs(x) >= Math.abs(y)
  ? _fast2Diff(x, y)
  : _fast2Diff(-y, -x);

// Functions to test grouped by signature
const fnBySig = {
  op1: { split, inv1 },
  op2: { inv2 },
  op11: { normalize, fast2Diff, add11, mul11, sub11, div11 },
  op12: { sub12, div12 },
  op21: { add21, mul21, sub21, div21 },
  op22: { add22, mul22, sub22, div22 },
  opa1: { sum1, prod1 },
  opa2: { sum2, prod2 },
} satisfies FnBySigOpt;

type FnBySig = typeof fnBySig;
type TestedFunctions = UnionToIntersection<FnBySig[keyof FnBySig]>;
type FnName = keyof TestedFunctions;

type ArgsListBySig = {[K in keyof FnBySig]: Array<Parameters<FnSig[K]>> };
type FnOutputList = {[K in FnName]: Array<ReturnType<TestedFunctions[K]>> };

// Pseudo-random number generator
const rng = xoroshiro128plus(2345);
const random = randomFn(rng, true);
function randWithin(min: number, max: number) {
  return (max - min) * (random(0, 1) - 1) + min;
}

// Lists of arguments (grouped by FnSig) to pass to the TestedFunctions
const argsList = initArgsList<ArgsListBySig>(fnBySig);

// Fill argsList with number sequences of increasing length
for (let len = 3; len < 1e4; len = Math.floor(len*1.5)) {
  const emin = Math.max(-52, exponent(FLOAT64_MIN**(1/len))) - 0.25;
  const emax = Math.min(52, exponent(Number.MAX_VALUE**(1/len))) - 0.25;
  const rmax = len < 100 ? 500 : (len < 1000 ? 50 : 5);

  for (let r = 0; r < rmax; r++) {
    const list: f64[] = [];
    const list2: TwoF64[] = [];

    for (let i = 0; i < len; i++) {
      // randWithin(2**emin, 2**emax) yields sequences whose sum1 have no error
      const exp = randWithin(emin, emax);
      const sign = random(0, 1) - 1 > 0.4 ? 1 : -1;
      const x = random(exp, sign);
      const xx = normalize(x, random(exp - 53, sign));
      list.push(x);
      list2.push(xx);
    }

    argsList['opa1'].push([list]);
    argsList['opa2'].push([list2]);
  }
}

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
    argsList['op2'].push([wx]);
    argsList['op11'].push([x, y]);
    argsList['op12'].push([x, yz]);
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
