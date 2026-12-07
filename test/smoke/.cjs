const assert = require('node:assert/strict');
const { styleText } = require('node:util');
const { add, twof64 } = require('twofloat');
const twofloat = require('twofloat');

const start = performance.now();

const [hi, lo] = add(twof64(0.1), twof64(0.2));
assert.equal(hi, 0.3);
assert.equal(lo, 1.1102230246251564e-17);

assert.equal(twofloat.add, add);
assert.equal(twofloat.twof64, twof64);

const duration = (performance.now() - start).toFixed(4);
const check = styleText('green', '✓');
const build = styleText('cyan', '[CJS]');
const time = styleText('gray', `(${duration} ms)`);
console.log(check, build, time);
