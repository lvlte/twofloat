/**
 * @file Pre-test for math functions (exponentiation, logarithms, roots)
 *
 * NB. trigonometric/hyperbolic functions are tested separately
 */

import { writeFileSync } from 'node:fs';
import { styleText } from 'node:util';
import path from 'node:path';

import { exponent } from '@lvlte/ulp';
import { xoroshiro128plus } from 'pure-rand/generator/xoroshiro128plus';

import {
  type FnSig,
  type UnionToIntersection,
  type FnBySigOpt,
  type Sign,
  randomFn,
  E_SPLIT_MAX,
  collectOutputs,
  initArgsList,
  type PArgsFnType,
  type ProcessArgsFn,
} from '../../utils.js';

import {
  normalize,
  abs,
  add11,
  square_1,
  square_2,
  cube_1,
  cube_2,
  exp_1,
  exp_2,
  expm1_1,
  expm1_2,
  powint_1,
  powint_2,
  pow_11,
  pow_12,
  pow_21,
  pow_22,
  _linpow_1,
  _logpow_1,
  _logpowltr,
  _linpow_2,
  _logpow_2,
  sqrt_1,
  sqrt_2,
  cbrt_1,
  cbrt_2,
  nthroot_1,
  nthroot_2,
  ln_1,
  ln_2,
  log2_1,
  log2_2,
  log10_1,
  log10_2,
  rem2pi_1,
  rem2pi_2,
  rempi_1,
  rempi_2,
} from '../../../src/index.js';

const timestamp = performance.now();

// Functions to test grouped by signature
const fnBySig = {
  op1: { square_1, cube_1, sqrt_1, cbrt_1, ln_1, log2_1, log10_1, rempi_1, rem2pi_1 },
  op2: { square_2, cube_2, sqrt_2, cbrt_2, ln_2, log2_2, log10_2, rempi_2, rem2pi_2 },
  op1n: { _linpow_1, _logpow_1, _logpowltr, powint_1, nthroot_1 },
  op2n: { _linpow_2, _logpow_2, powint_2, nthroot_2 },
  exp1: { exp_1, expm1_1 },
  exp2: { exp_2, expm1_2 },
  op11: { pow_11 },
  op12: { pow_12 },
  op21: { pow_21 },
  op22: { pow_22 },
} satisfies FnBySigOpt;

type FnBySig = typeof fnBySig;
type TestedFunctions = UnionToIntersection<FnBySig[keyof FnBySig]>;
type FnName = keyof TestedFunctions;
type ArgsListBySig = {[K in keyof FnBySig]: Array<Parameters<FnSig[K]>> };
type FnOutputList = {[K in FnName]: Array<ReturnType<TestedFunctions[K]>> };
type FnArgs = {[K in FnName]: Parameters<TestedFunctions[K]> };

// Return the appropriate processArgs callback for the given function. The role
// of the callback is to make the function parameters fit its domain if needed.
const processArgsFn = ((fnName: FnName): ProcessArgsFn<keyof FnBySig> => {
  switch (fnName) {
    case 'sqrt_1':
    case 'ln_1':
    case 'log2_1':
    case 'log10_1':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = Math.abs(args[0]);
        return args;
      };

    case 'pow_11':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = Math.abs(args[0]);
        return args;
      };

    case 'pow_12':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = Math.abs(args[0]);
        return args;
      };

    case 'sqrt_2':
    case 'ln_2':
    case 'log2_2':
    case 'log10_2':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = abs(args[0]);
        return args;
      };

    case 'pow_21':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = abs(args[0]);
        return args;
      };

    case 'pow_22':
      return (...args: FnArgs[typeof fnName]) => {
        args[0] = abs(args[0]);
        return args;
      };

    case '_linpow_1':
    case '_logpow_1':
    case '_logpowltr':
      return (...args: FnArgs[typeof fnName]) => {
        args[1] = Math.abs(args[1]);
        return args;
      };

    case '_linpow_2':
    case '_logpow_2':
      return (...args: FnArgs[typeof fnName]) => {
        args[1] = Math.abs(args[1]);
        return args;
      };

    case 'nthroot_1':
      return (...args: FnArgs[typeof fnName]) => {
        const [x, n] = args;
        args[1] = Math.abs(n);
        if (x < 0 && n % 2 === 0) {
          args[0] = -x;
        }

        return args;
      };

    case 'nthroot_2':
      return (...args: FnArgs[typeof fnName]) => {
        const [[xhi, xlo], n] = args;
        args[1] = Math.abs(n);

        if (xhi < 0 && n % 2 === 0) {
          args[0] = [-xhi, -xlo];
        }

        return args;
      };

    default:
      return ((...args: FnArgs[typeof fnName]) => args) as ProcessArgsFn<keyof FnBySig>;
  }
}) as PArgsFnType<keyof FnBySig>;

// Pseudo-random number generator
const rng = xoroshiro128plus(2468);
const random = randomFn(rng, true);
const rand = randomFn(rng, false);

// Lists of arguments (grouped by FnSig) to pass to the TestedFunctions
const argsList = initArgsList<ArgsListBySig>(fnBySig);

const emin = -106;
const emax = 53;

for (let exp = emin; exp <= emax; exp++) {
  for (const sign of [1, -1] as const) {
    for (let r = 0; r < 100; r++) {
      const x = random(exp, sign);
      const y = random(exp - 52, sign);
      const xy = add11(x, y);

      if ([x, y, ...xy].some(v => !Number.isFinite(v))) {
        continue;
      }

      argsList['op1'].push([x]);
      argsList['op2'].push([xy]);
    }

    // power functions
    const exp_max = Math.min(Math.trunc(1022 / Math.abs(exp)), 1022);
    for (let n = 3; n <= exp_max;) {
      for (let r = 0; r < 10; r++) {
        const x = random(exp, sign);

        if (!Number.isFinite(x**n) || Math.abs(exponent(x**n)) >= E_SPLIT_MAX) {
          continue;
        }

        const xx = normalize(x, random(exp - 52, -sign as Sign));
        const exp_sign = r % 2 ? -1 : 1;
        const sn = exp_sign * n;
        const p = exp_sign * (n - rand());
        const pp = normalize(p, random(exponent(p) - 52, 1));
        argsList['op1n'].push([x, sn]);
        argsList['op2n'].push([xx, sn]);
        argsList['op11'].push([x, p]);
        argsList['op12'].push([x, pp]);
        argsList['op21'].push([xx, p]);
        argsList['op22'].push([xx, pp]);
      }

      n = n > 50 ? Math.trunc(n * (1 + random(-2, 1))) : n + 1;
    }
  }
}

// e^x specific input range
// - e^-745.134 < Number.MIN_VALUE
// - e^+709.783 > Number.MAX_VALUE
const e_negx = Math.log2(-Math.log(Number.MIN_VALUE)) - 1;
const e_posx = Math.log2(Math.log(Number.MAX_VALUE)) - 1;
for (const [sign, e_emax] of [[1, e_posx], [-1, e_negx]] as const) {
  const emaxint = Math.floor(e_emax);
  for (let exp = emin; exp <= e_emax; exp = exp === emaxint ? e_emax : exp + 1) {
    for (let r = 0; r < 200; r++) {
      const x = random(exp, sign);
      const y = random(exp - 52, sign);
      const xy = add11(x, y);
      argsList['exp1'].push([x]);
      argsList['exp2'].push([xy]);
    }
  }
}

const fnOutput = collectOutputs<FnOutputList>(fnBySig, argsList, processArgsFn);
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
