// prim.js -- Prim's algorithm, priority-queue version with lazy deletion
// (CENG383 lecture notes, Section 6.8). No user-interface code in this file.
//
// Node:    node prim.js tests/T1.txt
// Chrome:  <script src="prim.js"></script>
'use strict';

// Reads the course format: "n m", then m lines "u v w" (vertices 0 .. n-1).
// Returns { n, m, adj }, where adj[v] is the list of { to, w } at vertex v.
function parseGraph(text) {
  const trimmed = text.trim();
  const numbers = trimmed === '' ? [] : trimmed.split(/\s+/).map(Number);
  const [n, m] = numbers;

  if (!Number.isInteger(n) || n < 1 || !Number.isInteger(m) || m < 0) {
    throw new Error('the first line must be "n m" with n >= 1 and m >= 0');
  }
  if (numbers.length !== 2 + 3 * m) {
    throw new Error(`expected ${m} edges "u v w" after the first line`);
  }

  const adj = Array.from({ length: n }, () => []);
  for (let i = 0; i < m; i++) {
    const u = numbers[2 + 3 * i];
    const v = numbers[3 + 3 * i];
    const w = numbers[4 + 3 * i];
    const isVertex = (x) => Number.isInteger(x) && x >= 0 && x < n;
    if (!isVertex(u) || !isVertex(v) || !Number.isFinite(w)) {
      throw new Error(`edge ${i + 1} is not valid: ${u} ${v} ${w}`);
    }
    adj[u].push({ to: v, w });
    adj[v].push({ to: u, w }); // undirected: store both directions
  }
  return { n, m, adj };
}

// Binary min-heap of { key, vertex } pairs. Smallest key on top;
// on equal keys, the smaller vertex number, the tie rule of the array version
// in the notes (Section 6.3).
class MinHeap {
  constructor() {
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(key, vertex) {
    const items = this.items;
    items.push({ key, vertex });
    let i = items.length - 1;
    while (i > 0) { // move the new pair up
      const up = (i - 1) >> 1;
      if (!MinHeap.less(items[i], items[up])) break;
      [items[i], items[up]] = [items[up], items[i]];
      i = up;
    }
  }

  pop() { // call only when size > 0
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      while (true) { // move the last pair down from the root
        const left = 2 * i + 1;
        const right = left + 1;
        let best = i;
        if (left < items.length && MinHeap.less(items[left], items[best])) best = left;
        if (right < items.length && MinHeap.less(items[right], items[best])) best = right;
        if (best === i) break;
        [items[i], items[best]] = [items[best], items[i]];
        i = best;
      }
    }
    return top;
  }

  static less(a, b) {
    return a.key < b.key || (a.key === b.key && a.vertex < b.vertex);
  }
}

// Returns { mst, total, parent, key }. mst lists the tree edges { u, v, w }
// in the order they are added. If the graph is not connected, the result is
// the minimum spanning forest: one tree per component.
//
// onStep is optional: if given, it is called once after every pop with a
// snapshot of the whole state (see makeStep). Without it nothing is recorded.
//
// The @names at the ends of lines let primCode() find the lines that ran in a
// step; lines marked @record only serve the recording and are not displayed.
function prim(graph, s = 0, onStep = null) {
  const n = graph.n;
  const key = new Array(n).fill(Infinity); // best offer so far
  const parent = new Array(n).fill(-1);    // where it comes from (-1 = NIL)
  const inTree = new Array(n).fill(false); // already in the tree?
  const mst = [];
  let total = 0;
  const pq = new MinHeap();

  let root = s; // start vertex of the current tree
  let next = 0; // every vertex before next is already in a tree
  while (root < n) {
    key[root] = 0; //@root
    pq.push(0, root); //@root
    while (pq.size > 0) { //@pop
      const top = pq.pop(); // the pair with the smallest key //@pop
      const u = top.vertex; //@pop
      const pushed = []; //@record
      if (inTree[u]) { // stale pair: skip it //@pop
        if (onStep) onStep(makeStep(graph, top, root, true, pushed, key, parent, inTree, mst, total, pq)); //@record
        continue; //@stale
      }
      inTree[u] = true; //@join
      if (parent[u] !== -1) { // a root joins without an edge //@join
        mst.push({ u: parent[u], v: u, w: key[u] }); //@edge
        total += key[u]; //@edge
      }
      for (const { to, w } of graph.adj[u]) { //@join
        if (!inTree[to] && w < key[to]) { // outside, better offer //@scan
          key[to] = w; //@offer
          parent[to] = u; //@offer
          pq.push(w, to); //@offer
          if (onStep) pushed.push({ key: w, vertex: to }); //@record
        }
      }
      if (onStep) onStep(makeStep(graph, top, root, false, pushed, key, parent, inTree, mst, total, pq)); //@record
    }
    // This component is finished: start a new tree at the next outside vertex.
    while (next < n && inTree[next]) next++;
    root = next;
  }
  return { mst, total, parent, key };
}

// ---------- Step recording (used by the app, never by test mode) ----------

// The source of prim() as it is shown to the learner: [{ text, tag }], one
// entry per line. It is read from the running function itself, so the code on
// the screen is always the code that computed the result.
function primCode() {
  return prim.toString().split(/\r?\n/)
    .map((line) => {
      const [, text, tag] = line.match(/^(.*?)(?:\s*\/\/@(\w+))?$/);
      return { text, tag: tag || null };
    })
    .filter((line) => line.tag !== 'record');
}

// Snapshot of the state after one pop. Everything is copied, so later steps
// cannot change it.
function makeStep(graph, top, root, stale, pushed, key, parent, inTree, mst, total, pq) {
  const u = top.vertex;
  const isRoot = !stale && u === root;
  const hasEdge = !stale && !isRoot;

  // Which groups of lines ran in this step?
  const ran = new Set(['pop']);
  if (isRoot) ran.add('root');
  if (stale) ran.add('stale');
  else ran.add('join');
  if (hasEdge) ran.add('edge');
  if (!stale && graph.adj[u].length > 0) ran.add('scan');
  if (pushed.length > 0) ran.add('offer');
  const lines = [];
  primCode().forEach((line, i) => {
    if (ran.has(line.tag)) lines.push(i + 1);
  });

  // Candidate edges: u in the tree, v outside; cheapest first.
  const candidates = [];
  for (let a = 0; a < graph.n; a++) {
    if (!inTree[a]) continue;
    for (const { to, w } of graph.adj[a]) {
      if (!inTree[to]) candidates.push({ u: a, v: to, w });
    }
  }
  candidates.sort((x, y) => x.w - y.w || x.v - y.v || x.u - y.u);

  // The queue, smallest pair first. outdated: a better offer exists or the
  // vertex has joined, so this pair will be skipped as stale when it is popped.
  const queue = [...pq.items]
    .sort((x, y) => (MinHeap.less(x, y) ? -1 : 1))
    .map((x) => ({ ...x, outdated: inTree[x.vertex] || x.key > key[x.vertex] }));

  return {
    pop: { ...top },                       // the pair taken from the queue
    stale,                                 // true: skipped, nothing changed
    edge: hasEdge ? { ...mst[mst.length - 1] } : null, // edge added in this step
    pushed,                                // pairs pushed in this step
    mst: mst.map((e) => ({ ...e })),       // the tree so far
    total,
    candidates,
    key: [...key],
    parent: [...parent],
    inTree: [...inTree],
    queue,
    lines,                                 // line numbers in primCode(), from 1
  };
}

// Node only: export the functions, and run test mode when called directly.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseGraph, MinHeap, prim, primCode };

  if (require.main === module) {
    const file = process.argv[2];
    if (!file) {
      console.error('usage: node prim.js <graph-file>');
      process.exit(1);
    }
    try {
      const graph = parseGraph(require('fs').readFileSync(file, 'utf8'));
      const { mst, total } = prim(graph, 0);
      const connected = mst.length === graph.n - 1 ? 'yes' : 'no';
      console.log(`weight ${total} edges ${mst.length} connected ${connected}`);
    } catch (err) {
      console.error(`error: ${err.message}`);
      process.exit(1);
    }
  }
}
