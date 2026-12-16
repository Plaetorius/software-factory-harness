import assert from 'node:assert/strict'
import {total} from './total.mjs'
assert.equal(total(0,12),0,'subtotal after clear')
assert.equal(total(2,12),24,'multiple items')
assert.equal(total(3,7),21,'non-default price')
