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
// on equal keys, the smaller vertex number (like std::pair in the notes).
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
function prim(graph, s = 0) {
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
    key[root] = 0;
    pq.push(0, root);
    while (pq.size > 0) {
      const u = pq.pop().vertex; // the smallest key
      if (inTree[u]) continue;   // stale pair: skip it
      inTree[u] = true;
      if (parent[u] !== -1) {    // a root joins without an edge
        mst.push({ u: parent[u], v: u, w: key[u] });
        total += key[u];
      }
      for (const { to, w } of graph.adj[u]) {
        if (!inTree[to] && w < key[to]) { // outside, better offer
          key[to] = w;
          parent[to] = u;
          pq.push(w, to);
        }
      }
    }
    // This component is finished: start a new tree at the next outside vertex.
    while (next < n && inTree[next]) next++;
    root = next;
  }
  return { mst, total, parent, key };
}

// Node only: export the functions, and run test mode when called directly.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseGraph, MinHeap, prim };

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
