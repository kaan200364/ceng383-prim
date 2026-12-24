// generate.js -- writes tests/T9.txt and tests/T10.txt (rule from Appendix A).
// Run: node tests/generate.js
//
// For i = 0 .. n-1 and each step d (in list order): if j = i + d < n,
// add the edge  i j w  with  w = ((i + 1) * (j + 3)) mod M + 1.
'use strict';

const fs = require('fs');
const path = require('path');

const GRAPHS = [
  { name: 'T9', n: 1000, steps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], M: 101, m: 9945 },
  { name: 'T10', n: 100000, steps: [1, 7], M: 1009, m: 199992 },
];

for (const { name, n, steps, M, m } of GRAPHS) {
  const edges = [];
  for (let i = 0; i < n; i++) {
    for (const d of steps) {
      const j = i + d;
      if (j < n) edges.push(`${i} ${j} ${((i + 1) * (j + 3)) % M + 1}`);
    }
  }

  // The handout gives the exact m: a different count means this generator is wrong.
  if (edges.length !== m) {
    throw new Error(`${name}: generated ${edges.length} edges, expected ${m}`);
  }

  const file = path.join(__dirname, `${name}.txt`);
  fs.writeFileSync(file, `${n} ${m}\n${edges.join('\n')}\n`);
  console.log(`${name}: n = ${n}, m = ${m} -> ${file}`);
}
