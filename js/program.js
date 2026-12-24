// program.js -- stage 6: the priority queue, stale pairs, the code, running time.
// Loaded before stages.js; uses the step recording of player.js. All line
// numbers and counts are read from prim() or from real runs, never typed in.
'use strict';

// ---------- Line numbers of prim(), as they are shown on the screen ----------

function linesWithTag(...tags) {
  return primCode().flatMap((line, i) => (tags.includes(line.tag) ? [i + 1] : []));
}

function linesStarting(...beginnings) {
  const code = primCode();
  return beginnings.map((text) => {
    const index = code.findIndex((line) => line.text.trim().startsWith(text));
    if (index === -1) throw new Error(`prim() has no line that starts with: ${text}`);
    return index + 1;
  });
}

// [13, 14] -> "lines 13–14", [27] -> "line 27"
function lineText(numbers) {
  const first = Math.min(...numbers);
  const last = Math.max(...numbers);
  return first === last ? `line ${first}` : `lines ${first}–${last}`;
}

const capital = (text) => text[0].toUpperCase() + text.slice(1);

// ---------- From pseudocode to prim() ----------

// [line in the lecture notes, its text, lines of prim(), explanation]
function pseudocodeRows() {
  const [stop, pop, vertex, test] = linesWithTag('pop');
  const [join, edgeTest, neighbours] = linesWithTag('join');
  const [setKey, setParent, push] = linesWithTag('offer');
  return [
    ['2–3', 'for each vertex v: key[v] ← ∞, parent[v] ← NIL, inTree[v] ← false',
      linesStarting('const key', 'const parent', 'const inTree'), 'Nobody is in the tree and nobody has an offer. NIL is −1.'],
    ['4', 'key[s] ← 0', linesWithTag('root'), 'The start vertex gets key 0. Its pair is the first one in the queue.'],
    ['5', 'repeat n times', [stop], 'Not exactly n times: the loop runs once for every pair, and some pairs are stale.'],
    ['6', 'u ← the vertex with inTree[u] = false and the smallest key[u]', [pop, vertex, test, ...linesWithTag('stale')],
      'The top pair of the queue gives the smallest key. If its vertex is already in the tree, take the next pair.'],
    ['7', 'inTree[u] ← true', [join, edgeTest, ...linesWithTag('edge')], 'u joins. We also write down the edge and add its weight.'],
    ['8', 'for each edge {u, v} with inTree[v] = false', [neighbours, ...linesWithTag('scan')], 'Look at the neighbours of u. In the code, v is called to.'],
    ['9', 'if w(u, v) < key[v]', linesWithTag('scan'), 'Is the new edge better than the best offer so far?'],
    ['10', 'key[v] ← w(u, v), parent[v] ← u', [setKey, setParent], 'Remember the better offer.'],
    ['new', 'not in the pseudocode', [push], 'Put the better offer into the queue as a new pair.'],
    ['11', 'return parent', linesStarting('return'), 'The parent array describes the tree. We also return the edges and the total.'],
  ];
}

function pseudocodeTable() {
  const code = primCode();
  return table(['Notes', 'Pseudocode', 'In prim()', 'What it does'], pseudocodeRows().map(([number, text, lines, meaning]) => [
    number,
    text,
    html('div', { class: 'code-cell' }, ...lines.map((n) => html('div', {},
      html('span', { class: 'code-number' }, String(n)), html('code', {}, code[n - 1].text.replace(/\s*\/\/.*$/, '').trim())))),
    meaning,
  ]));
}

// ---------- One step, explained through the code ----------

function describeCode(step) {
  const popLines = linesWithTag('pop');
  if (!step.pop) {
    return [
      html('h3', {}, 'The start'),
      html('p', {}, `${capital(lineText(linesStarting('const key', 'const pq')))} create the arrays and an empty queue. ${capital(lineText(linesWithTag('root')))} give the start vertex key 0 and push its pair ${pairText(step.queue[0])}.`),
    ];
  }
  const u = step.pop.vertex;
  const items = [`${capital(lineText(popLines))}: the queue is not empty. Pop the smallest pair, ${pairText(step.pop)}. So u = ${u}.`];
  if (step.stale) {
    items.push(
      `inTree[${u}] is already true, so the pair is stale.`,
      `${capital(lineText(linesWithTag('stale')))}: continue goes back to ${lineText([popLines[0]])}. Nothing else runs.`,
    );
  } else {
    const [join] = linesWithTag('join');
    items.push(step.edge
      ? `${capital(lineText([join, ...linesWithTag('edge')]))}: vertex ${u} joins, the edge ${cable(step.edge)} is written down, and total becomes ${step.total}.`
      : `${capital(lineText([join]))}: the start vertex ${u} joins. It has no parent, so no edge is written down.`);
    items.push(step.pushed.length > 0
      ? `${capital(lineText([linesWithTag('join').pop(), ...linesWithTag('offer')]))}: better offers for ${andList(step.pushed.map((p) => p.vertex))}. Push ${andList(step.pushed.map(pairText))}.`
      : `${capital(lineText([linesWithTag('join').pop(), ...linesWithTag('scan')]))}: no neighbour gets a better offer. Nothing is pushed.`);
  }
  if (step.queue.length === 0) items.push(`The queue is empty, so the loop ends. The tree has weight ${step.total}.`);
  return [
    html('h3', {}, step.stale ? `Pop ${pairText(step.pop)}: stale` : `Pop ${pairText(step.pop)}: vertex ${u} joins`),
    html('ul', { class: 'offers' }, ...items.map((text) => html('li', {}, text))),
  ];
}

// ---------- The life of the pair (7,4) ----------

// The steps in which something happens to vertex 4 on the campus graph.
function storyOfVertex4(steps) {
  const has = (list, key) => list.some((p) => p.vertex === 4 && p.key === key);
  const pairsOf4 = steps.flatMap((step) => step.pushed.filter((p) => p.vertex === 4));
  const [old, better] = pairsOf4;
  return {
    old,
    better,
    pushedOld: steps.findIndex((step) => has(step.pushed, old.key)),
    pushedBetter: steps.findIndex((step) => has(step.pushed, better.key)),
    joins: steps.findIndex((step) => step.pop && !step.stale && step.pop.vertex === 4),
    skipped: steps.findIndex((step) => step.stale && step.pop.vertex === 4),
  };
}

// ---------- Counting ----------

function countWork(graph) {
  const steps = recordRun(graph, 0);
  return {
    pushes: 1 + steps.reduce((sum, step) => sum + step.pushed.length, 0), // 1: the start pair
    pops: steps.length,
    stale: steps.filter((step) => step.stale).length,
  };
}

const big = (x) => Math.round(x).toLocaleString('en-US');

function renderStage6(root, taskDone) {
  const steps = buildSteps(CAMPUS, 0);
  const story = storyOfVertex4(steps);
  const oldPair = pairText(story.old);
  const newPair = pairText(story.better);

  root.append(
    html('h2', {}, 'Why a priority queue?'),
    html('p', {}, 'In every round the program needs the outside vertex with the smallest key. The simple way is to look at all n keys, every time. With n rounds that makes n × n looks. For a road map with a million crossings this is a million times a million, and almost all of these looks read a key that has not changed.'),
    html('p', {}, 'A priority queue keeps the smallest key ready on top. It is stored as a heap, a structure in which one push or one pop moves a pair only about log₂ of the queue size many places. log₂ grows very slowly: for a queue with a million pairs it is about 20.'),

    html('h2', {}, 'Why pairs (key, vertex)?'),
    html('p', {}, 'The key decides the order. The vertex tells us who made it to the top: a 4 alone would not say which vertex joins. If two keys are equal, the smaller vertex number comes first.'),

    html('h2', {}, `The story of the pair ${oldPair}`),
    html('p', {}, `A pair inside the queue cannot be changed. So when vertex 4 gets a better offer, the program does not repair ${oldPair}. It pushes a second pair, ${newPair}, and leaves the old one where it is. Now ${oldPair} is outdated. It does no harm, because the smaller pair always comes out first.`),
  );

  // Every row of the story has a button that shows this moment in the step view.
  const storyRow = (position, text) => {
    const jump = button(`Pop ${position}`, 'button button--quiet', () => {
      control.go(position);
      view.scrollIntoView({ block: 'start' });
    });
    jump.setAttribute('aria-label', `Show pop ${position} in the step view`);
    return [jump, text, steps[position].queue.map(pairText).join(' ')];
  };
  root.append(
    table(['Step', 'What happens to vertex 4', 'Queue afterwards'], [
      storyRow(story.pushedOld, `Vertex 2 joins and offers the edge 2–4. ${oldPair} is pushed.`),
      storyRow(story.pushedBetter, `Vertex 3 joins and offers the cheaper edge 3–4. ${newPair} is pushed, and ${oldPair} is now outdated.`),
      storyRow(story.joins, `${newPair} comes out first. Vertex 4 joins the tree.`),
      storyRow(story.skipped, `${oldPair} comes out. Vertex 4 is already in the tree: the pair is stale, and the program skips it.`),
    ]),
    html('p', {}, 'This method is called lazy deletion: old pairs are not removed at once, but thrown away when they come out.'),

    html('h2', {}, 'From pseudocode to the program'),
    html('p', {}, 'On the left is the pseudocode with the line numbers of the lecture notes. On the right are the lines of prim(), the function that finds every minimum spanning tree in this app.'),
    pseudocodeTable(),
    html('p', {}, `${capital(lineText(linesStarting('while (root', 'root = next')))} contain one more loop around all this. It matters only for a graph that is not connected: when the queue is empty and vertices are left over, the program starts a new tree.`),

    html('h2', {}, 'Watch the queue and the code'),
    html('p', {}, 'The same run on the campus graph, seen from inside the program. Use Next and Back, or the → and ← keys.'),
  );

  // Step view
  const stepBar = html('div', { class: 'player-steps' });
  const queues = html('div');
  const counts = html('ul', { class: 'facts work-counts' });
  const picture = html('div');
  const explanation = html('div', { class: 'player-explanation program-explanation', 'aria-live': 'polite' });
  const code = codeView();
  code.element.classList.add('code--tall');
  const view = html('div', { class: 'player' },
    html('div', { class: 'lab-picture' }, stepBar, queues, counts, picture),
    html('div', { class: 'panel' }, explanation, html('h3', {}, 'prim()'), code.element));
  root.append(view);

  const drawing = drawGraph(picture, CAMPUS, { title: 'Campus graph, Prim from vertex 0', showWeights: true });
  drawLegend(picture, [['tree', 'in the tree'], ['chosen', 'added in this step'], ['candidate', 'candidate: leads out'], ['inside', 'both ends in the tree'], ['plain', 'not reached yet']]);

  const counter = html('span', { class: 'player-counter' });
  const last = steps.length - 1;
  const control = stepper(last, 'Back', 'Next', (position) => {
    const step = steps[position];
    counter.textContent = position === 0 ? `Start, before pop 1 of ${last}` : `Pop ${position} of ${last}`;
    queues.replaceChildren(
      html('h3', {}, 'Queue before the pop'),
      position === 0 ? html('p', { class: 'queue-empty' }, 'empty') : queueList(steps[position - 1]),
      html('h3', {}, position === 0 ? 'Queue after the start' : 'Queue after this step'),
      queueList(step));
    const soFar = steps.slice(0, position + 1);
    const fact = (name, value) => html('li', {}, html('span'), html('span', {}, name), html('span', { class: 'value' }, String(value)));
    counts.replaceChildren(
      fact('Pushes so far', soFar.reduce((sum, s) => sum + s.pushed.length, 0)),
      fact('Pops so far', position),
      fact('Stale pairs skipped', soFar.filter((s) => s.stale).length));
    paintStep(drawing, CAMPUS, step);
    explanation.replaceChildren(...describeCode(step));
    code.mark(step.lines);
    if (position === last) taskDone();
  });
  stepBar.append(control.element, counter);
  control.start();
  listenToKeys(view, (key) => {
    if (key === 'ArrowRight') control.by(1);
    else if (key === 'ArrowLeft') control.by(-1);
    else return false;
    return true;
  });

  // Running time
  const measured = [['Campus', CAMPUS], ['Graph H', GRAPH_H], ['Graph W', GRAPH_W]].map(([name, graph]) => {
    const work = countWork(graph);
    return [name, graph.n, graph.edges.length, graph.edges.length + 1, work.pushes, work.pops, work.stale];
  });
  const compare = (name, n, m) => [name, big(n), big(m), big(n * n), big(m * Math.log2(n))];
  root.append(
    html('h2', {}, 'How long does it take?'),
    html('p', {}, 'Count the pushes. The program looks at every edge twice, once from each end. When it looks for the second time, the other end is already in the tree, so nothing is pushed. Each edge therefore causes at most one push. With the pair of the start vertex, a connected graph with m edges needs at most m + 1 pushes, and exactly as many pops.'),
    table(['Graph', 'n', 'm', 'Limit m + 1', 'Pushes', 'Pops', 'Stale'], measured),
    html('p', {}, 'Each push and each pop costs about log₂ m steps at most, so all of them together cost about m × log m steps. The program also reads every neighbour list once. That is 2m entries, because every edge is in two lists. This grows more slowly than m × log m, so it does not change the result. Because m is smaller than n², log m is smaller than 2 × log n, so we may write log n instead:'),
    html('p', { class: 'message message--good' }, 'The running time is O(m log n), where n is the number of vertices and m the number of edges.'),
    html('p', {}, 'The O means that we leave out constant factors like the 2 and look only at how the time grows. Is it better than looking at all keys in every round? That depends on the graph:'),
    table(['Graph', 'Vertices n', 'Edges m', 'All keys: n²', 'Queue: m × log₂ n'], [
      compare('Road network', 1e6, 2.5e6),
      compare('Every pair joined', 2000, (2000 * 1999) / 2),
    ]),
    html('p', {}, 'Most real networks have few edges for their size, like the road network, and there the queue wins clearly. If almost every pair of vertices is joined, the simple way is faster.'),
  );
}

function questionsStage6() {
  const steps = buildSteps(CAMPUS, 0);
  const story = storyOfVertex4(steps);
  const oldPair = pairText(story.old);
  const newPair = pairText(story.better);
  const at = steps[story.skipped];
  const end = steps[steps.length - 1];
  const stale = steps.filter((step) => step.stale);
  const work = countWork(CAMPUS);
  const m = CAMPUS.edges.length;
  // Without the stale test every stale pair adds its vertex's edge once more.
  const wrongEdges = end.mst.length + stale.length;
  const wrongTotal = end.total + stale.reduce((sum, step) => sum + step.key[step.pop.vertex], 0);
  const [testLine] = linesWithTag('stale');
  const [scanLine] = linesWithTag('scan');
  return [
    {
      text: `On the campus graph the pair ${oldPair} comes out of the queue when vertex 4 is already in the tree. Why was it still in the queue?`,
      options: [
        { text: `It stayed there when the better pair ${newPair} was pushed.`, correct: true, why: 'The program cannot change a pair inside the queue. It pushes a new one and skips the old one later.' },
        { text: 'It was pushed again after vertex 4 had joined the tree.', correct: false, why: `Line ${scanLine} makes offers only to vertices outside the tree, so nothing is pushed for vertex 4 after it has joined.` },
        { text: 'The queue gave out the pairs in the wrong order.', correct: false, why: `The order is right: ${newPair} has the smaller key and came out first. ${oldPair} had to wait until 7 was the smallest key.` },
      ],
    },
    {
      text: `Somebody deletes the stale test (lines ${testLine - 1}–${testLine + 1}). What happens when ${oldPair} comes out?`,
      options: [
        { text: `The edge ${at.parent[4]}–4 is added a second time.`, correct: true, why: `The program would add the edge from parent[4] = ${at.parent[4]} again. At the end it would report ${wrongEdges} edges and weight ${wrongTotal} instead of ${end.mst.length} and ${end.total}.` },
        { text: 'The edge 2–4 is added to the tree.', correct: false, why: `The program does not remember where a pair came from. It uses parent[4], and that is ${at.parent[4]} since the better offer.` },
        { text: 'Nothing, the result stays the same.', correct: false, why: `Vertex 4 would join again, and its edge would be counted again. The report would say ${wrongEdges} edges for ${CAMPUS.n} vertices.` },
      ],
    },
    {
      text: 'A connected graph has n vertices and m edges. How many pairs does the program push at most?',
      options: [
        { text: 'm + 1', correct: true, why: `At most one push for each edge, and one for the start vertex. The campus graph has m = ${m}, so the limit is ${m + 1}. The real number is ${work.pushes}. Each push and pop costs about log m steps at most. That gives O(m log m), which is the same as O(m log n).` },
        { text: 'n', correct: false, why: `A vertex can be pushed more than once, each time it gets a better offer. The campus graph has ${CAMPUS.n} vertices but ${work.pushes} pushes.` },
        { text: '2m', correct: false, why: 'Each edge is looked at twice, but at the second look the other end is already in the tree, so only one of the two looks can push.' },
      ],
    },
  ];
}
