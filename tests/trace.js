// trace.js -- prints every pop of Prim in the format of the lecture notes, p. 15.
// Run: node tests/trace.js [graph-file] [start]     (default: T1.txt, start 0)
//      add --full for the arrays, the candidates and the code lines too
'use strict';

const fs = require('fs');
const path = require('path');
const { parseGraph, prim, primCode } = require('../prim.js');

const full = process.argv.includes('--full');
const [file = path.join(__dirname, 'T1.txt'), start = '0'] =
  process.argv.slice(2).filter((a) => a !== '--full');

const pair = (p) => `(${p.key},${p.vertex})`;
const list = (items) => items.join(' ') || 'empty';
const code = primCode();

function printStep(step) {
  const u = step.pop.vertex;
  let what;
  if (step.stale) what = 'stale, skip';
  else if (step.edge) what = `${u} joins via ${step.edge.u}-${step.edge.v}`;
  else what = `${u} joins`;
  if (step.pushed.length > 0) what += `; push ${list(step.pushed.map(pair))}`;
  console.log(`${`pop ${pair(step.pop)}: ${what}`.padEnd(46)} queue: ${list(step.queue.map(pair))}`);

  if (full) {
    const show = (x) => (x === Infinity ? 'inf' : x);
    console.log(`    key        ${step.key.map(show).join(' ')}`);
    console.log(`    parent     ${step.parent.join(' ')}`);
    console.log(`    inTree     ${step.inTree.map((x) => (x ? 'T' : 'F')).join(' ')}`);
    console.log(`    tree       ${list(step.mst.map((e) => `${e.u}-${e.v}`))}  (weight ${step.total})`);
    console.log(`    candidates ${list(step.candidates.map((e) => `${e.u}-${e.v}(${e.w})`))}`);
    console.log('    code');
    for (const i of step.lines) console.log(`      ${String(i).padStart(2)}  ${code[i - 1].text}`);
    console.log('');
  }
}

const steps = [];
prim(parseGraph(fs.readFileSync(file, 'utf8')), Number(start), (step) => steps.push(step));
steps.forEach(printStep);
console.log(`${steps.length} pops, ${steps.filter((s) => s.stale).length} of them stale`);
