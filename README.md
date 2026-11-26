# twofloat

[![CI](https://github.com/lvlte/twofloat/actions/workflows/ci.yml/badge.svg)](https://github.com/lvlte/twofloat/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/lvlte/twofloat/graph/badge.svg)](https://codecov.io/gh/lvlte/twofloat)
[![npm version](https://img.shields.io/npm/v/twofloat)](https://www.npmjs.com/package/twofloat)
[![license](https://img.shields.io/github/license/lvlte/twofloat)](LICENSE)

`twofloat` is a comprehensive math library for TS/JS that implements [double-double arithmetic](https://en.wikipedia.org/wiki/Quadruple-precision_floating-point_format#Double-double_arithmetic), delivering **106 bits of significand precision** with minimal overhead (~31–33 significant decimal digits, without requiring bigint, strings, or heavy arbitrary-precision libraries).

## Features

- All the standard JS [`Math`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math) functions/constants (and more) with twice the precision of 64-bit floats.
- Core algorithms with formally proven error bounds (Joldes et al., 2017).
- Extensively tested against 512-bit `BigFloat` operations via [Julia](https://github.com/julialang/julia).
- Pure functions operating directly on lightweight tuples.
- Seamless integration in Node.js, browsers and bundlers (ESM/CJS).
- Well documented (TSDoc/Intellisense) - full API reference coming soon.

## Install

```bash
npm install twofloat
```

Or load from a CDN:

- [jsdelivr](https://www.jsdelivr.com/package/npm/twofloat)
- [unpkg](https://unpkg.com)
- [esm.sh](https://esm.sh/#docs)

## What is Double-Double Arithmetic ?

Standard IEEE 754 double-precision numbers (64-bit floats, `number` in JS, aliased as `f64` in this library) provide 53 bits of significand precision (~15–17 decimal digits).

In high-precision scientific computing, especially when dealing with sensitive iterative algorithms, 53 bits can be insufficient and lead to catastrophic cancellation and cumulative rounding errors.

Double-double arithmetic represents a number `x` as an unevaluated sum of two standard `f64` numbers `x = [xₕᵢ, xₗₒ]` such that mathematically `x = xₕᵢ + xₗₒ`, and where `|xₗₒ| < ulp(xₕᵢ)` after normalization. This representation enables the effective significand to reach at least 106 bits of precision while still taking advantage of native floating-point hardware instructions (_at least_ because the bits of `xₕᵢ` and `xₗₒ` are not necessarily adjacent).

### Canonical Representation

A normalized twofloat number is represented by the `TwoF64` tuple:

```typescript
type TwoF64 = readonly [hi: number, lo: number];
```

Where canonical/normalized means:
- `hi` contains the most significant bits and `lo` contains the least significant bits.
- The bits of `hi` and `lo` do not overlap: the most significant bit in `lo` is less than the least significant bit in `hi`.

Every twofloat operation returns a canonical result, which allows maintaining the highest possible accuracy during subsequent calculations. This also guarantees that `hi` is always the closest `f64` approximation of the mathematical sum `hi + lo`.

A threefloat type `ThreeF64` (triple-double expansion) is also provided and used internally for high-accuracy intermediate computations and range reduction.

## What you need to know

*TL;DR: only a small subset of IEEE 754 floating-point numbers are exactly what their literal representation says they are.*

Let's consider the classic case `0.1 * 3 = 0.30000000000000004`.

Much like `1/3` in decimal, the binary representation of `1/10` does not terminate, as is the case for most rational numbers in binary. So **when you write or see the (IEEE 754 64-bit float) literal `0.1`, remember it's only the closest `f64` approximation of the mathematical value `0.1`**, i.e.

```typescript
// See the hidden digits wrapped in square brackets
const x = 0.1;    // 0.10000000000000000[55511151231257827021181583404541015625]

// These are hidden to preserve developer sanity, until they come across:
const y = x * 3;  // 0.30000000000000004[44089209850062616169452667236328125]

console.log(y === 0.3); // false 🤯
```

There is no bug, it's just that a non-significant (hidden) part of `x` multiplied by `3` becomes significant relative to the f64 representation of `0.3`, so we actually see the approximation error we didn't see earlier.

When using double-double arithmetic, a common mistake is to think this case will be addressed with `mul(0.1, 3)`. Although the result will be better than `0.1 * 3`, this is still wrong because we start with a f64 approximation of `1/10` while we could start with a twofloat approximation:

```typescript
import { mul, twof64 } from 'twofloat';

// ❌ Inaccurate: the f64 value is multiplied by 3
const x1 = 0.1;
const r1 = mul(x1, 3);       // [0.30000000000000004, -2.7755575615628914e-17]

// ✅ Accurate: use the TwoF64 value constructed from the number literal `0.1`
const x2 = twof64(0.1);       // [0.1, -5.551115123125783e-18]
const r2 = mul(x2, 3);        // [0.3, 1.1102230246251563e-17]
```

In both `x2` and `r2`, see how the lo part compensates for the intrinsic (hidden) roundoff error of the hi part.

NB. f64 [safe integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger#description) literals don't need to be converted since their literal (decimal) representation always matches their binary value exactly.

*Recommended reading: [David Goldberg’s classic paper](https://dl.acm.org/doi/epdf/10.1145/103162.103163)*

## API Reference Overview

### Conversion

The `twof64` helper accepts f64 number literals, decimal strings, bigint numbers, and bigint rationals. It returns the closest representable `TwoF64` number to the given argument.

```typescript
import { twof64, E, eq } from 'twofloat';

// f64 number literal
console.log(twof64(1e-7));                    // [1e-7, 4.525188817411374e-24]
console.log(twof64(1e+23));                   // [1e+23, 8388608]

// decimal strings of arbitrary precision (supports exponential notation)
const e = twof64('2.718281828459045235360287471352662497757');
console.log(eq(e, E));                        // true

// bigint
console.log(twof64(1180710183065307828541n)); // [1.1807101830653078e+21, -11971]
console.log(twof64(10n**23n));                // [1e+23, 8388608]

// rational
const rOneThird = twof64([1n, 3n]);
const sOneThird = twof64('0.3333333333333333333333333333333333333333');
console.log(eq(rOneThird, sOneThird));        // true
```

Note that you can also use specialized, type-specific methods directly (recommended where performance is critical):

```typescript
twof64.fromLiteral(x: number): TwoF64;
twof64.fromString(str: string): TwoF64;
twof64.fromBigInt(x: bigint): TwoF64;
twof64.fromRational(r: [num: bigint, den: bigint]): TwoF64;
```

*Don't use `fromLiteral` if the input is the result of previous calculations (a number literal is a number written literally in the source code).*

### Twofloat Constants

Constant names are consistent with those from the standard JS `Math` library.

```typescript
import {
  // basic constants
  ZERO, ONE, NaN2, INF, NINF,

  // math constants
  PI, TAU, E, LN2, LN10, LOG2E, LOG10E, SQRT2, SQRT3, SQRT1_2,

  // ThreeF64 math constants (THREE.*: THREE.PI, THREE.TAU, THREE.E, etc.)
  THREE
} from 'twofloat';
```

### Basic Arithmetic

```typescript
import { add, sub, mul, div, inv, sum, prod } from 'twofloat';
```

### Exponentiation

```typescript
import { square, cube, pow, powint, exp, expm1 } from 'twofloat';
```

### Roots

```typescript
import { sqrt, cbrt, nthRoot } from 'twofloat';
```

### Logarithms

```typescript
import { ln, log2, log10 } from 'twofloat';
```

### Trigonometric Functions

Trigonometric functions accept angles in radians and perform exact argument reduction using triple-precision constants.

```typescript
import { sin, cos, tan, cot, sec, csc } from 'twofloat';
```

### Inverse Trigonometric Functions

```typescript
import { asin, acos, atan, acot, asec, acsc } from 'twofloat';
```

### Hyperbolic Functions

```typescript
import { sinh, cosh, tanh, coth, sech, csch } from 'twofloat';
```

### Inverse Hyperbolic Functions

```typescript
import { asinh, acosh, atanh, acoth, asech, acsch } from 'twofloat';
```

### Modular Arithmetic

```typescript
// Remainder after division by π or 2π
import { rempi, rem2pi } from 'twofloat';
```

### Rounding & Utilities

```typescript
import { abs, neg, sign, floor, ceil, trunc, round, min, max } from 'twofloat';
```

### Comparisons & Predicates

```typescript
import {
  eq, lt, gt, le, ge, // ==, <, >, ≤, ≥
  isZero, isOne, isNaN2, isFinite, isInfinite, isInteger, isSafeInteger, isSafeTwoInteger
} from 'twofloat';
```

### Function Signature and Naming Convention

Every operation is implemented by type-specific functions that accept `f64` and/or `TwoF64` operands, and a main (wrapper) function with a more flexible signature that dispatches to the specific implementation depending on the input arguments.

Main function names are consistent with those from the standard [`Math`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math) library.

Type-specific functions follow the naming convention `<op><suffix>` (modulo minor exceptions), where `<op>` is the name of the main function and `<suffix>` is a n-digits sequence where `n` is the number of expected arguments and where each digit is either `1` for `f64`, `2` for `TwoF64`, or in rare cases `3` for `ThreeF64`. To prevent confusion, most of the math functions, in particular those already having a digit in their name, have an underscore `_` that clearly separates the operation name from the argument suffix.

For example, binary operations have a two-digit suffix:

```typescript
// Commutative (`mul12` not implemented since redundant with `mul21`)
function mul(x: f64 | TwoF64, y: f64 | TwoF64): TwoF64;
function mul11(x: f64, y: f64): TwoF64;
function mul21(x: TwoF64, y: f64): TwoF64;
function mul22(x: TwoF64, y: TwoF64): TwoF64;

// Non-commutative
function div(x: f64 | TwoF64, y: f64 | TwoF64): TwoF64;
function div11(x: f64, y: f64): TwoF64;
function div12(x: f64, y: TwoF64): TwoF64;
function div21(x: TwoF64, y: f64): TwoF64;
function div22(x: TwoF64, y: TwoF64): TwoF64;
```

Unary operations have a one-digit suffix:

```typescript
function expm1(x: f64 | TwoF64): TwoF64;
function expm1_1(x: f64): TwoF64;
function expm1_2(x: TwoF64): TwoF64;
```

We recommend using the main functions by default, and opting for type-specific implementations where performance is a concern.

## Contributing

Issues and PRs are welcome! Whether you want to contribute code, report bugs, request a feature, improve documentation, create your own custom build, or simply run the test suites locally, please see our [Contributing Guide](CONTRIBUTING.MD).

## References

- T.J. Dekker (1971), A floating-point technique for extending the available precision, *Numerische Mathematik*, 18, 224–242.
- J.R. Shewchuk (1997), Adaptive precision floating-point arithmetic and fast robust geometric predicates, *Discrete Computational Geometry*, 18, 305–363.
- M. Joldeş, J.-M. Muller and V. Popescu (2017), Tight and rigorous error bounds for basic
building blocks of double-word arithmetic, *ACM Transactions on Mathematical Software*, 44, 1–27.
- S. Graillat (2009), Accurate Floating Point Product and Exponentiation, *IEEE Transactions on Computers*, 58 (7), 994–1000.
- D. E. Knuth (1998), *The Art of Computer Programming*, Vol. 2, 3rd edition, Addison–Wesley.
- W. Kahan (2006), Lecture Notes on the Status of IEEE Standard 754 for Binary Floating-Point Arithmetic, EECS Department, University of California, Berkeley.

## License

[MIT](LICENSE) © [lvlte](https://github.com/lvlte)
