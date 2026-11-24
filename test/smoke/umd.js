// @ts-nocheck
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { styleText } from 'node:util';

const ctx = {};
vm.runInNewContext(fs.readFileSync('./dist/umd/twofloat.min.js', 'utf8'), ctx);

const twofloat = ctx.twofloat;

if (!twofloat) {
  throw new Error('UMD global missing');
}

const { add, twof64 } = twofloat;
const start = performance.now();

const [hi, lo] = add(twof64(0.1), twof64(0.2));
assert.equal(hi, 0.3);
assert.equal(lo, 1.1102230246251564e-17);

const duration = (performance.now() - start).toFixed(4);
const check = styleText('green', '✓');
const build = styleText('cyan', '[UMD]');
const time = styleText('gray', `(${duration} ms)`);
console.log(check, build, time);
