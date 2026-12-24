// run-tests.js -- runs every test in expected.txt, then compares Prim with
// Kruskal on 300 random graphs. Prints the report and saves it to results.txt.
// Run: node tests/run-tests.js
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { parseGraph, prim } = require('../prim.js');

const PRIM = path.join(__dirname, '..', 'prim.js');
const TIME_LIMIT_MS = 5000; // the handout's limit for T10, used for every test
const RANDOM_GRAPHS = 300;
const SEED = 383;           // fixed seed: every run checks the same graphs

const report = [];
function print(line) {
  console.log(line);
  report.push(line);
}

// ---------- Part 1: the graph files, run through the real test mode ----------

function runFile(name, expected) {
  const file = path.join(__dirname, `${name}.txt`);
  const begin = process.hrtime.bigint();
  const run = spawnSync(process.execPath, [PRIM, file], {
    encoding: 'utf8',
    timeout: TIME_LIMIT_MS,
  });
  const ms = Number(process.hrtime.bigint() - begin) / 1e6; // includes Node's start

  let output = run.stdout.trimEnd();
  if (run.error) output = `(${run.error.code === 'ETIMEDOUT' ? 'over the time limit' : run.error.message})`;
  else if (run.status !== 0) output = run.stderr.trim();

  const pass = output === expected && ms < TIME_LIMIT_MS;
  print(`${pass ? 'PASS' : 'FAIL'}  ${name.padEnd(4)} ${ms.toFixed(0).padStart(5)} ms  ${output}`);
  if (!pass) print(`      expected:      ${expected}`);
  return pass;
}

// ---------- Part 2: Prim against Kruskal on random graphs ----------

// Small random number generator with a seed (Math.random cannot be repeated).
function makeRandom(seed) {
  let state = seed;
  return (low, high) => { // whole number from low to high, both included
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return low + Math.floor((state / 2 ** 32) * (high - low + 1));
  };
}

function makeUnionFind(n) {
  const boss = Array.from({ length: n }, (_, v) => v);
  const find = (v) => {
    while (boss[v] !== v) v = boss[v];
    return v;
  };
  return (u, v) => { // false: u and v were already connected (a cycle)
    const a = find(u);
    const b = find(v);
    boss[a] = b;
    return a !== b;
  };
}

function kruskal(n, edges) {
  const union = makeUnionFind(n);
  let total = 0;
  let count = 0;
  for (const [u, v, w] of [...edges].sort((a, b) => a[2] - b[2])) {
    if (union(u, v)) {
      total += w;
      count++;
    }
  }
  return { total, count };
}

function compareWithKruskal() {
  const random = makeRandom(SEED);
  let agreed = 0;
  let notConnected = 0;

  for (let i = 1; i <= RANDOM_GRAPHS; i++) {
    const n = random(1, 12);
    const m = n === 1 ? 0 : random(0, 2 * n);
    const edges = [];
    while (edges.length < m) {
      const u = random(0, n - 1);
      const v = random(0, n - 1);
      if (u !== v) edges.push([u, v, random(-5, 15)]); // equal weights are likely
    }
    const start = random(0, n - 1);
    const text = `${n} ${m}\n${edges.map((e) => e.join(' ')).join('\n')}\n`;

    const { mst, total, parent, key } = prim(parseGraph(text), start);
    const expected = kruskal(n, edges);
    if (expected.count < n - 1) notConnected++;

    const union = makeUnionFind(n);
    const noCycle = mst.every((e) => union(e.u, e.v));
    // The final arrays must describe the same tree as the mst list.
    const arraysMatch = mst.every((e) => parent[e.v] === e.u && key[e.v] === e.w) &&
      parent.filter((p) => p !== -1).length === mst.length;
    if (total === expected.total && mst.length === expected.count && noCycle && arraysMatch) {
      agreed++;
    } else {
      print(`FAIL  random graph ${i}, start ${start}: Prim ${total} (${mst.length} edges), ` +
        `Kruskal ${expected.total} (${expected.count} edges), cycle: ${noCycle ? 'no' : 'yes'}, ` +
        `parent/key match the tree: ${arraysMatch ? 'yes' : 'no'}`);
      print(text);
    }
  }

  const pass = agreed === RANDOM_GRAPHS;
  print(`${pass ? 'PASS' : 'FAIL'}  Prim = Kruskal on ${agreed} of ${RANDOM_GRAPHS} random graphs ` +
    `(${notConnected} not connected, seed ${SEED})`);
  return pass;
}

// ---------- Main ----------

if (!['T9.txt', 'T10.txt'].every((f) => fs.existsSync(path.join(__dirname, f)))) {
  require('./generate.js');
}

print(`Node ${process.version}, ${process.platform}, ${new Date().toISOString()}`);
print('');

const tests = fs.readFileSync(path.join(__dirname, 'expected.txt'), 'utf8')
  .split(/\r?\n/)
  .filter((line) => line.trim() !== '')
  .map((line) => {
    const [, name, expected] = line.trim().match(/^(\S+)\s+(.*)$/);
    return { name, expected };
  });
const passed = tests.filter((t) => runFile(t.name, t.expected)).length;

print('');
const randomPass = compareWithKruskal();
print('');
const allPass = passed === tests.length && randomPass;
print(`${allPass ? 'ALL PASS' : 'SOME TESTS FAILED'}: ${passed} of ${tests.length} graph files`);

fs.writeFileSync(path.join(__dirname, 'results.txt'), report.join('\n') + '\n');
process.exitCode = allPass ? 0 : 1;
