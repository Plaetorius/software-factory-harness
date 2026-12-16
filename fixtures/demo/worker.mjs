import {readFileSync,writeFileSync} from 'node:fs'
const input=readFileSync(0,'utf8')
// A reproducible stand-in. Intentionally miss one example on the first attempt.
const expression=input.includes('non-default price')?'count * price':'count * 12'
writeFileSync('fixtures/demo/total.mjs','export function total(count, price) {\n  return '+expression+';\n}\n')
