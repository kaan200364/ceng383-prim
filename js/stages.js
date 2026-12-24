// stages.js -- the lesson: example graphs, the six stages, the check questions,
// and the rule that a stage opens only when the check before it is passed.
'use strict';

// ---------- Example graphs (vertices, edges, positions; never answers) ----------

const CAMPUS = { // graph G of the lecture notes
  n: 7,
  edges: [[0, 1, 4], [0, 2, 3], [1, 2, 5], [1, 3, 6], [2, 4, 7], [3, 4, 2],
    [3, 5, 9], [4, 5, 8], [4, 6, 10], [5, 6, 1], [1, 4, 11]],
  pos: [[75, 205], [225, 85], [225, 320], [445, 75], [445, 325], [640, 110], [650, 335]],
  width: 730,
  height: 420,
};
const CAMPUS_NAMES = ['Library', 'Cafeteria', 'Dormitory', 'Lab', 'Gym', 'Lecture Hall', 'Office'];

const GRAPH_W = { // graph W of the exercises
  n: 5,
  edges: [[0, 1, 2], [0, 2, 6], [1, 2, 3], [1, 3, 8], [2, 3, 5], [2, 4, 7], [3, 4, 9]],
  pos: [[90, 180], [290, 55], [290, 305], [610, 55], [610, 305]],
  width: 730,
  height: 360,
};

const SMALL_GRAPH = { // our own test graph T12
  n: 4,
  edges: [[0, 1, 1], [0, 2, 2], [1, 2, 5], [1, 3, 6], [2, 3, 3]],
  pos: [[90, 180], [365, 60], [365, 300], [640, 180]],
  width: 730,
  height: 360,
};

// ---------- Small graph helpers (for the lesson, not Prim) ----------

const edgeName = ([u, v]) => `${u}–${v}`;

// The graph in the form that parseGraph() and prim() in prim.js expect.
function primInput({ n, edges }) {
  return parseGraph(`${n} ${edges.length}\n${edges.map((e) => e.join(' ')).join('\n')}`);
}

function edgeIndex(graph, u, v) {
  return graph.edges.findIndex(([a, b]) => (a === u && b === v) || (a === v && b === u));
}

function neighboursOf(graph, v) {
  return graph.edges
    .filter(([a, b]) => a === v || b === v)
    .map(([a, b]) => (a === v ? b : a))
    .sort((a, b) => a - b);
}

// The pieces (connected groups of vertices) made by the given edges.
function piecesOf(n, edges) {
  const piece = Array.from({ length: n }, (_, v) => v);
  for (const [u, v] of edges) {
    const from = piece[u];
    const to = piece[v];
    for (let x = 0; x < n; x++) if (piece[x] === from) piece[x] = to;
  }
  const groups = new Map();
  piece.forEach((p, v) => groups.set(p, [...(groups.get(p) || []), v]));
  return [...groups.values()];
}

// A path from one vertex to another along the given edges, or null.
function findPath(edges, from, to, visited = [from]) {
  if (from === to) return visited;
  for (const [u, v] of edges) {
    const next = u === from ? v : v === from ? u : null;
    if (next === null || visited.includes(next)) continue;
    const path = findPath(edges, next, to, [...visited, next]);
    if (path) return path;
  }
  return null;
}

// Everything stage 2 says about a set of chosen edges.
function describeChoice(graph, chosen) {
  const loopEdges = [];
  let loop = null; // one loop, as a list of vertices
  for (const edge of chosen) {
    // An edge is on a loop if its ends stay connected without it.
    const path = findPath(chosen.filter((e) => e !== edge), edge[0], edge[1]);
    if (path) {
      loopEdges.push(edge);
      if (!loop) loop = [...path, edge[0]];
    }
  }
  const pieces = piecesOf(graph.n, chosen);
  return {
    loop,
    loopEdges,
    pieces,
    cost: chosen.reduce((sum, e) => sum + e[2], 0),
    isSpanningTree: pieces.length === 1 && !loop,
  };
}

// Tries every choice of n - 1 edges: possible only because the graphs are tiny.
function countSpanningTrees({ n, edges }) {
  let count = 0;
  (function choose(from, chosen) {
    if (chosen.length === n - 1) {
      if (piecesOf(n, chosen).length === 1) count++;
      return;
    }
    for (let i = from; i < edges.length; i++) choose(i + 1, [...chosen, edges[i]]);
  })(0, []);
  return count;
}

// ---------- HTML helpers ----------

function html(name, attributes = {}, ...children) {
  const element = document.createElement(name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

function button(text, className, action) {
  const element = html('button', { type: 'button', class: className }, text);
  element.addEventListener('click', action);
  return element;
}

function termList(terms) {
  return html('dl', { class: 'terms' }, ...terms.map(([term, meaning]) =>
    html('div', {}, html('dt', {}, term), html('dd', {}, meaning))));
}

function table(headings, rows, note = '') {
  return html('div', { class: 'table-box', tabindex: '0', role: 'group', 'aria-label': 'Table' },
    html('table', {},
      html('thead', {}, html('tr', {}, ...headings.map((h) => html('th', { scope: 'col' }, h)))),
      html('tbody', {}, ...rows.map((row) => html('tr', {}, ...row.map((cell) => html('td', {}, cell)))))),
    ...(note ? [html('p', { class: 'table-note' }, note)] : []));
}

// Shows the chosen edges of a tree that the learner builds (stages 2 and 3).
function paintChoice(view, graph, chosen, state) {
  graph.edges.forEach((e, i) => {
    view.setEdge(i, !chosen.has(i) ? 'plain' : state.loopEdges.includes(e) ? 'loop' : 'tree');
  });
  for (let v = 0; v < graph.n; v++) {
    const used = graph.edges.some(([a, b], i) => chosen.has(i) && (a === v || b === v));
    view.setVertex(v, used ? 'tree' : 'plain');
  }
}

// Picture on the left, live text on the right.
function lab(root) {
  const picture = html('div', { class: 'lab-picture' });
  const panel = html('div', { class: 'panel', 'aria-live': 'polite' });
  root.append(html('div', { class: 'lab' }, picture, panel));
  return { picture, panel };
}

// ---------- Stage 1: Graphs ----------

function renderStage1(root) {
  root.append(
    html('p', {}, 'A university wants to connect its 7 buildings with fibre-optic cable. The paths on this map are the only places where a cable can be laid. Before we ask which cables to buy, we need a simple way to describe the map.'),
    html('p', {}, 'Click a building to see which buildings a single cable could reach from it. Then turn the map into a graph and click again.'),
  );

  const { picture, panel } = lab(root);
  const tools = html('div', { class: 'lab-tools' });
  picture.append(tools);

  let isMap = true;
  let selected = null;

  const view = drawGraph(picture, CAMPUS, {
    title: 'Campus with 7 buildings and 11 possible cable paths',
    names: CAMPUS_NAMES,
    onVertex(v) {
      selected = selected === v ? null : v; // a second click clears the choice
      update();
    },
  });
  const legend = html('div');
  picture.append(legend);

  const toggle = button('', 'button button--main', () => {
    isMap = !isMap;
    update();
  });
  tools.append(toggle);

  function update() {
    view.setMap(isMap);
    toggle.textContent = isMap ? 'Turn the map into a graph' : 'Show the map again';
    const near = selected === null ? [] : neighboursOf(CAMPUS, selected);
    for (let v = 0; v < CAMPUS.n; v++) {
      if (v === selected) view.setVertex(v, 'selected');
      else if (near.includes(v)) view.setVertex(v, 'link');
      else view.setVertex(v, 'plain');
    }
    CAMPUS.edges.forEach(([a, b], i) => view.setEdge(i, a === selected || b === selected ? 'link' : 'plain'));
    legend.replaceChildren();
    drawLegend(legend, [
      ...(isMap ? [] : [['plain', 'edge']]),
      ['link', isMap ? 'path from the chosen building' : 'edge at the chosen vertex'],
    ]);

    panel.replaceChildren();
    if (selected === null) {
      panel.append(
        html('h3', {}, isMap ? 'The map' : 'The graph'),
        html('p', {}, isMap
          ? 'Choose a building.'
          : 'Each building is now a numbered dot and each path is a line. The names, the grass and the pond are gone, because they do not matter for the cables. Choose a dot.'),
      );
      return;
    }
    const thing = isMap ? CAMPUS_NAMES[selected] : `Vertex ${selected}`;
    const reached = near.map((v) => (isMap ? CAMPUS_NAMES[v] : v)).join(', ');
    panel.append(
      html('h3', {}, thing),
      html('p', {}, isMap
        ? `One cable from here can reach ${near.length} buildings: ${reached}.`
        : `It has ${near.length} edges, so it has ${near.length} neighbours: ${reached}.`),
      html('p', {}, isMap
        ? `In the graph this building is number ${selected}.`
        : `On the map this vertex is the ${CAMPUS_NAMES[selected]}.`),
    );
  }
  update();

  root.append(
    html('h2', {}, 'The words we will use'),
    termList([
      ['Vertex', 'A point in the graph: here, one building. The plural is vertices.'],
      ['Edge', 'A line that joins two vertices: here, one possible cable. We write 3–5 for the edge between 3 and 5.'],
      ['Neighbour', 'Two vertices are neighbours if one edge joins them directly.'],
      ['Graph', 'A set of vertices together with the edges between them.'],
    ]),
    html('p', {}, 'A graph only says what is joined to what. You may draw the dots anywhere you like: as long as the same pairs are joined, it is the same graph.'),
  );
}

function questionsStage1() {
  const { n, edges } = CAMPUS;
  const near5 = neighboursOf(CAMPUS, 5);
  const vertexOption = (v) => ({
    text: `Vertex ${v}`,
    correct: near5.includes(v),
    why: near5.includes(v)
      ? `The edge ${edgeName([Math.min(v, 5), Math.max(v, 5)])} joins them directly. All neighbours of 5 are ${near5.join(', ')}.`
      : `No edge joins 5 and ${v} directly. Choose vertex 5 in the graph above and look at the lines that touch it.`,
  });
  return [
    {
      text: 'Which vertex is a neighbour of vertex 5?',
      options: [vertexOption(3), vertexOption(1), vertexOption(2)],
    },
    {
      text: 'How many edges does the campus graph have?',
      options: [
        { text: String(edges.length), correct: true, why: `There are ${edges.length} lines, one for each possible cable.` },
        { text: String(n), correct: false, why: `${n} is the number of vertices (the dots). Edges are the lines between them.` },
        { text: String(2 * edges.length), correct: false, why: 'You get this number if you count the lines at every vertex and add them up. Then each edge is counted twice, once at each end.' },
      ],
    },
    {
      text: 'A friend draws the graph again and puts vertex 6 on the far left. Every line still joins the same two vertices. What is different?',
      options: [
        { text: 'Only the picture. It is still the same graph.', correct: true, why: 'A graph is defined by which pairs are joined, not by where the dots are.' },
        { text: 'Vertex 6 has new neighbours, the dots on the left.', correct: false, why: 'Being close in the picture does not make two vertices neighbours. Only an edge does, and the edges did not change.' },
        { text: 'It is a new graph, because one vertex has moved.', correct: false, why: 'The position of a dot is not part of the graph. Compare the pairs that are joined: they are all the same.' },
      ],
    },
  ];
}

// ---------- Stage 2: Weights and spanning trees ----------

function renderStage2(root, taskDone) {
  root.append(
    html('p', {}, 'Cables cost money, and some paths are more expensive than others. We write the cost on each edge and call it the weight of the edge. The cost of a network is the sum of the weights of its edges.'),
    html('p', {}, 'Here is a smaller graph with 5 vertices. Choose edges until every vertex is connected to all the others, perhaps through other vertices, and no edge is wasted. Watch out for cycles: a cycle is a route along different edges that ends where it began and visits no other vertex twice.'),
  );

  const { picture, panel } = lab(root);
  const chosen = new Set(); // edge numbers
  const found = new Map();  // spanning trees found so far: name -> cost

  const tools = html('div', { class: 'lab-tools' });
  tools.append(button('Clear all edges', 'button', () => {
    chosen.clear();
    update();
  }));
  picture.append(tools);

  const view = drawGraph(picture, GRAPH_W, {
    title: 'Graph with 5 vertices and 7 weighted edges. Click an edge to choose it.',
    showWeights: true,
    onEdge(i) {
      if (!chosen.delete(i)) chosen.add(i);
      update();
    },
  });
  drawLegend(picture, [['plain', 'not chosen'], ['tree', 'chosen'], ['loop', 'chosen, part of a cycle']]);

  function update() {
    const { n, edges } = GRAPH_W;
    const list = edges.filter((_, i) => chosen.has(i));
    const state = describeChoice(GRAPH_W, list);

    paintChoice(view, GRAPH_W, chosen, state);

    const fact = (ok, name, value, mark) => html('li', {},
      html('span', { class: 'mark', 'aria-hidden': 'true' }, mark || (ok ? '✓' : '○')),
      html('span', {}, name),
      html('span', { class: 'value' }, value));
    const facts = html('ul', { class: 'facts' },
      fact(list.length === n - 1, 'Edges chosen', `${list.length} of ${n - 1}`),
      fact(!state.loop, 'Cycle', state.loop ? 'yes' : 'none', state.loop ? '✗' : '✓'),
      fact(state.pieces.length === 1, 'Separate pieces', String(state.pieces.length)),
      html('li', {}, html('span'), html('span', {}, 'Total cost'), html('span', { class: 'value' }, String(state.cost))));

    let kind = '';
    let text;
    if (list.length === 0) {
      text = `Nothing is connected yet: ${n} vertices, ${n} separate pieces. Click an edge to choose it.`;
    } else if (state.loop) {
      kind = ' message--bad';
      text = `${state.loop.join('–')} is a cycle. You can remove any one of its edges and lose no connection, so one of them is wasted money.`;
    } else if (!state.isSpanningTree) {
      text = `No cycle so far. The pieces are ${state.pieces.map((p) => `{${p.join(', ')}}`).join(' ')}. Choose an edge that joins two different pieces.`;
    } else {
      kind = ' message--good';
      text = `✓ This is a spanning tree: ${n - 1} edges, one piece, no cycle. It costs ${state.cost}. Can you build a different one?`;
      found.set(list.map(edgeName).join(', '), state.cost);
      taskDone();
    }

    panel.replaceChildren(html('h3', {}, 'Your network'), facts, html('p', { class: `message${kind}` }, text));
    if (found.size > 0) {
      panel.append(
        html('h3', {}, 'Spanning trees you found'),
        html('ul', { class: 'found' }, ...[...found].map(([name, cost]) => html('li', {}, `${name}: cost ${cost}`))),
      );
    }
  }
  update();

  root.append(
    html('h2', {}, 'What you just built'),
    termList([
      ['Weight', 'The number on an edge: here, the cost of that cable.'],
      ['Cycle', 'A walk along different edges that ends where it began and visits no other vertex twice. In a cycle, one edge is always unnecessary.'],
      ['Spanning tree', 'A choice of edges that connects every vertex and has no cycle.'],
    ]),
    html('h2', {}, 'Why always n − 1 edges?'),
    html('p', {}, 'Write n for the number of vertices. Before you choose anything, every vertex is alone, so there are n separate pieces. An edge that closes no cycle joins two pieces into one, so the number of pieces goes down by exactly 1. To get from n pieces to 1 piece you need n − 1 such edges. Here n = 5, so every spanning tree has 4 edges.'),
    html('p', {}, 'The number of edges is always the same, but the cost is not. That is the subject of the next stage.'),
  );
}

function questionsStage2() {
  const edge = (name) => GRAPH_W.edges.find((e) => edgeName(e) === name);
  const treeOption = (names, why) => {
    const state = describeChoice(GRAPH_W, names.map(edge));
    return { text: names.join(', '), correct: state.isSpanningTree, why };
  };
  const costNames = ['0–1', '0–2', '2–3', '2–4'];
  const costWeights = costNames.map((name) => edge(name)[2]);
  const cost = costWeights.reduce((a, b) => a + b, 0);
  const vertices = 8;
  return [
    {
      text: `The edges ${costNames.join(', ')} form a spanning tree of the graph above. What does it cost?`,
      options: [
        { text: String(cost), correct: true, why: `Add the weights of its edges: ${costWeights.join(' + ')} = ${cost}.` },
        { text: String(costWeights.length), correct: false, why: `${costWeights.length} is the number of edges. For the cost, add the numbers written on them.` },
        { text: String(Math.max(...costWeights)), correct: false, why: 'That is only the most expensive edge. Every chosen cable has to be paid for.' },
      ],
    },
    {
      text: 'Which choice is a spanning tree of the graph above?',
      options: [
        treeOption(['0–1', '1–2', '2–3', '3–4'], 'It has 4 edges, reaches all 5 vertices and has no cycle.'),
        treeOption(['0–1', '0–2', '1–2', '3–4'], 'It has 4 edges, but 0–1–2–0 is a cycle, and 3 and 4 are cut off from the rest.'),
        treeOption(['0–1', '1–2', '2–3'], 'It has no cycle, but nothing reaches vertex 4. A spanning tree must reach every vertex.'),
      ],
    },
    {
      text: `Another graph has ${vertices} vertices. How many edges does each of its spanning trees have?`,
      options: [
        { text: String(vertices - 1), correct: true, why: `${vertices} separate pieces need ${vertices - 1} edges to become one piece.` },
        { text: String(vertices), correct: false, why: `${vertices - 1} edges already connect everything. One more would close a cycle.` },
        { text: String(vertices - 2), correct: false, why: `Each edge joins two pieces. After ${vertices - 2} edges there are still 2 pieces left.` },
      ],
    },
    {
      text: 'You have a spanning tree and add one more edge of the graph. What happens?',
      options: [
        { text: 'The new edge closes a cycle.', correct: true, why: 'Its two ends were already connected through the tree, so now there are two ways between them: a cycle.' },
        { text: 'The tree reaches one more vertex.', correct: false, why: 'A spanning tree already reaches every vertex, so there is no new vertex to reach.' },
        { text: 'It is still a tree, but costs more.', correct: false, why: 'A tree has no cycle. The ends of the new edge were already connected, so the new edge closes one.' },
      ],
    },
  ];
}

// ---------- Stage 3: The MST problem ----------

function renderStage3(root, taskDone) {
  const { n, edges } = CAMPUS;
  const treeCount = countSpanningTrees(CAMPUS);

  root.append(
    html('p', {}, 'Back to the campus, now with the cost of every cable. Many different spanning trees connect the 7 buildings, and they do not cost the same. The university wants the cheapest one.'),
    termList([
      ['Minimum spanning tree', 'A spanning tree with the smallest possible total weight, MST for short. If several trees share the smallest weight, each of them is an MST.'],
    ]),
    html('p', {}, 'Try to find it by hand. Build a spanning tree, then change it and try to make it cheaper. When you think you cannot do better, compare your best tree with the cheapest one.'),
  );

  const { picture, panel } = lab(root);
  const chosen = new Set();
  const found = new Map(); // spanning trees built by the learner: name -> cost
  let revealed = false;    // is the computed MST on the screen right now?

  const compare = button('Compare with the cheapest tree', 'button button--main', () => {
    if (found.size === 0) return;
    const { mst } = prim(primInput(CAMPUS), 0);
    chosen.clear();
    for (const { u, v } of mst) chosen.add(edgeIndex(CAMPUS, u, v));
    revealed = true;
    update();
    taskDone();
  });
  const clear = button('Clear all edges', 'button', () => {
    chosen.clear();
    revealed = false;
    update();
  });
  picture.append(html('div', { class: 'lab-tools' }, compare, clear));

  const view = drawGraph(picture, CAMPUS, {
    title: 'Campus graph with 7 vertices and 11 weighted edges. Click an edge to choose it.',
    showWeights: true,
    onEdge(i) {
      if (!chosen.delete(i)) chosen.add(i);
      revealed = false;
      update();
    },
  });
  drawLegend(picture, [['plain', 'not chosen'], ['tree', 'chosen'], ['loop', 'chosen, part of a cycle']]);

  function update() {
    const list = edges.filter((_, i) => chosen.has(i));
    const state = describeChoice(CAMPUS, list);
    paintChoice(view, CAMPUS, chosen, state);
    if (state.isSpanningTree && !revealed) found.set(list.map(edgeName).join(', '), state.cost);
    const best = found.size > 0 ? Math.min(...found.values()) : null;
    compare.setAttribute('aria-disabled', String(found.size === 0));

    let kind = '';
    let text;
    if (revealed) {
      kind = ' message--good';
      text = best === state.cost
        ? `✓ The cheapest tree costs ${state.cost}, and you found it. But could you have been sure without this button? You tried ${found.size} of ${treeCount} trees.`
        : `This is the cheapest tree. It costs ${state.cost}; your best tree costs ${best}, which is ${best - state.cost} more.`;
    } else if (state.loop) {
      kind = ' message--bad';
      text = `${state.loop.join('–')} is a cycle. Remove one of its edges. Which one saves the most money?`;
    } else if (state.isSpanningTree) {
      kind = ' message--good';
      text = `✓ A spanning tree of cost ${state.cost}. Can you make it cheaper? Add an edge, then remove a more expensive one from the cycle.`;
    } else {
      text = `Join the pieces ${state.pieces.map((p) => `{${p.join(', ')}}`).join(' ')}.`;
    }

    const row = (name, value) => html('li', {}, html('span'), html('span', {}, name), html('span', { class: 'value' }, String(value)));
    panel.replaceChildren(
      html('h3', {}, revealed ? 'The cheapest tree' : 'Your network'),
      html('ul', { class: 'facts' },
        row('Edges chosen', `${list.length} of ${n - 1}`),
        row('Total cost', state.cost),
        row('Your best tree', best === null ? 'none yet' : best),
        row('Trees you tried', `${found.size} of ${treeCount}`)),
      html('p', { class: `message${kind}` }, text),
    );
  }
  update();

  // Cayley's formula: a graph with all possible edges has n^(n-2) spanning trees.
  const complete = (vertices) => (BigInt(vertices) ** BigInt(vertices - 2)).toLocaleString('en-US');
  root.append(
    html('h2', {}, 'Why not simply try them all?'),
    html('p', {}, `The campus graph is tiny, and it already has ${treeCount} spanning trees. The number grows extremely fast with the size of the graph:`),
    table(['Graph', 'Vertices', 'Edges', 'Spanning trees'], [
      ['Graph of stage 2', GRAPH_W.n, GRAPH_W.edges.length, countSpanningTrees(GRAPH_W)],
      ['Campus', n, edges.length, treeCount],
      ['Every pair joined', 10, 45, complete(10)],
      ['Every pair joined', 20, 190, complete(20)],
    ]),
    html('p', {}, 'A computer that checks a billion trees per second would need about 8 million years for the last row. Trying is hopeless, and a good guess does not prove that nothing cheaper exists. We need a rule that leads straight to the cheapest tree.'),
  );
}

function questionsStage3() {
  const { n, edges } = CAMPUS;
  const cheapest = [...edges].sort((a, b) => a[2] - b[2]).slice(0, n - 1);
  const state = describeChoice(CAMPUS, cheapest);
  const mstCost = prim(primInput(CAMPUS), 0).total;
  return [
    {
      text: 'What is a minimum spanning tree?',
      options: [
        { text: 'A spanning tree with the smallest total weight', correct: true, why: 'It connects every vertex without a cycle, and no other spanning tree costs less.' },
        { text: 'A spanning tree with the smallest number of edges', correct: false, why: 'All spanning trees of a graph have the same number of edges, n − 1. They differ in total weight.' },
        { text: 'A tree that joins the two cheapest vertices', correct: false, why: 'The weights are on the edges, not on the vertices, and a spanning tree must reach every vertex.' },
      ],
    },
    {
      text: `The ${n - 1} cheapest edges of the campus graph are ${cheapest.map((e) => `${edgeName(e)} (${e[2]})`).join(', ')}. Together they cost ${state.cost}, less than the MST with ${mstCost}. Why are they not the answer?`,
      options: [
        { text: 'They do not connect all the buildings.', correct: !state.isSpanningTree, why: `${state.loop.join('–')} is a cycle, so one edge is wasted, and the pieces ${state.pieces.map((p) => `{${p.join(', ')}}`).join(' and ')} stay separate.` },
        { text: 'They are too few edges for 7 vertices.', correct: false, why: `The number is right: ${n} vertices need ${n - 1} edges. Look at where the edges are.` },
        { text: 'An MST must contain an expensive edge.', correct: false, why: 'There is no such rule. An expensive edge is used only when nothing cheaper can make the connection. Draw these edges and see what is missing.' },
      ],
    },
    {
      text: 'In some other graph you tried 10 of its many spanning trees. The best one costs 26. What do you know for sure?',
      options: [
        { text: 'The MST costs 26 or less.', correct: true, why: 'You have a tree of cost 26, so the minimum cannot be higher. It may be lower, in a tree that you did not try.' },
        { text: 'The MST costs exactly 26.', correct: false, why: 'Only if none of the other trees is cheaper, and you did not check them.' },
        { text: 'The MST costs less than 26.', correct: false, why: 'Perhaps you were lucky and already found the cheapest tree. Trying some of the trees cannot tell you.' },
      ],
    },
  ];
}

// ---------- Stage 4: Prim's idea ----------

// The days of the cable crew, taken from a real run of prim(). One entry per
// day: the network in the morning, the edges that lead out, the edge laid.
function crewDays(graph, start = 0) {
  const steps = [];
  prim(primInput(graph), start, (step) => steps.push(step));
  const joins = steps.filter((step) => !step.stale); // stale pops: stage 6
  return joins.slice(1).map((step, i) => ({
    before: joins[i],                 // state in the morning
    newest: joins[i].pop.vertex,      // the building that joined last
    candidates: joins[i].candidates,  // cheapest first
    laid: step.edge,
    after: step,
  }));
}

// The wrong rule: always go to the nearest unvisited neighbour of the vertex
// added last. Stops early if there is no such neighbour.
function nearestNeighbourWalk(graph, start = 0) {
  const visited = [start];
  const walk = [];
  while (visited.length < graph.n) {
    const at = visited[visited.length - 1];
    const options = graph.edges
      .filter(([u, v]) => (u === at && !visited.includes(v)) || (v === at && !visited.includes(u)))
      .map(([u, v, w]) => ({ u: at, v: u === at ? v : u, w }))
      .sort((a, b) => a.w - b.w);
    if (options.length === 0) break;
    walk.push({ at, options, laid: options[0] });
    visited.push(options[0].v);
  }
  return walk;
}

const cable = (e) => `${e.u}–${e.v} (${e.w})`;
const sumOf = (list) => list.reduce((sum, e) => sum + e.w, 0);

// Shows a growing network: laid edges, edges to compare, the edge laid today.
function paintNetwork(view, graph, start, laid, candidates, today) {
  const inside = new Set([start, ...laid.map((e) => e.v)]);
  const has = (list, i) => list.some((e) => edgeIndex(graph, e.u, e.v) === i);
  graph.edges.forEach(([u, v], i) => {
    if (today && has([today], i)) view.setEdge(i, 'chosen', 'today');
    else if (has(laid, i)) view.setEdge(i, 'tree');
    else if (has(candidates, i)) view.setEdge(i, 'candidate');
    else if (inside.has(u) && inside.has(v)) view.setEdge(i, 'inside');
    else view.setEdge(i, 'plain');
  });
  if (today) inside.add(today.v); // it joins today, so it is drawn as connected
  for (let v = 0; v < graph.n; v++) {
    if (inside.has(v)) view.setVertex(v, 'tree', '✓');
    else view.setVertex(v, 'plain');
  }
}

// Back and Next buttons for a position from 0 to last.
function stepper(last, backText, nextText, onChange) {
  let position = 0;
  const back = button(backText, 'button', () => move(position - 1));
  const next = button(nextText, 'button button--main', () => move(position + 1));
  function move(to) {
    if (to < 0 || to > last) return;
    position = to;
    back.setAttribute('aria-disabled', String(position === 0));
    next.setAttribute('aria-disabled', String(position === last));
    onChange(position);
  }
  return {
    element: html('div', { class: 'lab-tools' }, back, next),
    start: () => move(0),
    by: (change) => move(position + change),
    go: move,
  };
}

function renderStage4(root, taskDone) {
  let crewFinished = false;
  let comparisonFinished = false;
  const checkTask = () => {
    if (crewFinished && comparisonFinished) taskDone();
  };

  root.append(
    html('p', {}, 'Imagine a cable crew that starts at building 0. Every morning it looks at all cables that lead out of the network: one end at a connected building, the other end at a building that is not connected yet. It lays the cheapest of them, and the building at the far end joins the network.'),
    html('p', {}, 'Before you press Next day, guess which cable the crew will lay tomorrow.'),
    html('p', {}, 'The figures in the lecture notes show the network at the start of each day. There, the building that joins today is still white.'),
  );
  renderCrew(root, () => {
    crewFinished = true;
    checkTask();
  });

  root.append(
    html('h2', {}, 'This is Prim\'s algorithm'),
    html('p', { class: 'message message--good' }, 'Start with one vertex. Repeat until every vertex is in the tree: add the cheapest edge that leads from a vertex in the tree to a vertex outside it.'),
    html('p', {}, 'An edge with both ends in the tree never leads out again. If it is not an edge of the tree itself, adding it would close a cycle, so it is out for good.'),
    html('h2', {}, 'A tempting rule that fails'),
    html('p', {}, 'It sounds easier to look only at the building where the crew worked last and go on to its nearest unconnected neighbour. Run both rules side by side and watch for the first day on which they disagree.'),
  );
  renderComparison(root, () => {
    comparisonFinished = true;
    checkTask();
  });

  root.append(
    html('h2', {}, 'Why the cheapest edge that leads out is always right'),
    html('p', {}, 'Some edge must lead out of the network, or the rest would never be connected. Call the cheapest such edge e, and suppose somebody has a spanning tree without e that contains our network.'),
    html('p', {}, 'Add e to that tree. It closes a cycle. This cycle leaves our network through e, so it must come back through another edge that leads out. That other edge costs at least as much as e, because e is the cheapest. Remove it: we have a spanning tree again, and it costs the same or less.'),
    html('p', {}, 'So choosing e can never make the result worse. This is true every day, and that is why the finished tree is a minimum spanning tree.'),
  );
}

function renderCrew(root, onFinished) {
  const days = crewDays(CAMPUS);
  const { picture, panel } = lab(root);
  const rows = html('div');

  const control = stepper(days.length, 'Previous day', 'Next day', update);
  picture.append(control.element);
  const view = drawGraph(picture, CAMPUS, { title: 'The network of the cable crew on the campus graph', showWeights: true });
  drawLegend(picture, [['tree', 'laid earlier'], ['candidate', 'leads out'], ['chosen', 'laid today'], ['inside', 'both ends connected'], ['plain', 'not reached yet'], ['vertex', 'a vertex that joins today is already drawn blue']]);
  root.append(rows);

  // position 0 .. last-1: a day; position last: the finished network
  function update(position) {
    const day = days[position];
    const laid = days.slice(0, position).map((d) => d.laid);
    paintNetwork(view, CAMPUS, 0, laid, day ? day.candidates : [], day ? day.laid : null);

    if (day) {
      panel.replaceChildren(
        html('h3', {}, `Day ${position + 1}`),
        html('p', {}, `Connected in the morning: ${networkOf(day.before)}. Cables that lead out, cheapest first:`),
        html('ul', { class: 'candidates' }, ...day.candidates.map((e, i) => html('li', { class: i === 0 ? 'is-laid' : '' },
          html('span', {}, cable(e)),
          html('span', {}, [i === 0 ? 'laid today' : '', e.u === day.newest ? 'new' : ''].filter(Boolean).join(', '))))),
        html('p', {}, `Building ${day.laid.v} joins. Cost so far: ${day.after.total}.`),
      );
    } else {
      panel.replaceChildren(
        html('h3', {}, 'Finished'),
        html('p', { class: 'message message--good' }, `✓ ${days.length} days, ${laid.length} cables, all ${CAMPUS.n} buildings connected. Total cost: ${sumOf(laid)}.`),
        html('p', {}, 'This is the cheapest tree of stage 3, found without a single wrong guess.'),
      );
      onFinished();
    }

    rows.replaceChildren(table(
      ['Day', 'Connected in the morning', 'Cables that lead out (cost)', 'Laid', 'Joins'],
      days.slice(0, position + 1).map((d, i) => [
        i + 1,
        networkOf(d.before),
        html('span', {}, ...d.candidates.flatMap((e, k) => [k > 0 ? ', ' : '', html(e.u === d.newest ? 'u' : 'span', {}, cable(e))])),
        html('strong', {}, cable(d.laid)),
        d.laid.v,
      ]),
      'Underlined: new today, because it starts at the building that joined the day before.',
    ));
  }
  control.start();
}

const networkOf = (step) => `{${step.inTree.flatMap((inside, v) => (inside ? [v] : [])).join(', ')}}`;

function renderComparison(root, onFinished) {
  const choices = html('div', { class: 'lab-tools' });
  const area = html('div');
  root.append(choices, area);
  const graphs = [['Campus graph', CAMPUS], ['Small graph', SMALL_GRAPH]];
  const buttons = graphs.map(([name, graph], i) => button(name, 'button', () => show(i, graph)));
  choices.append(...buttons);

  function show(index, graph) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    const walk = nearestNeighbourWalk(graph);
    const days = crewDays(graph);
    const message = html('p', { class: 'message', 'aria-live': 'polite' });
    const control = stepper(days.length, 'Back', 'Next day', update);
    const side = (title) => {
      const heading = html('h3', {}, title);
      const cost = html('p', { class: 'cost' });
      const box = html('div', { class: 'lab-picture' }, heading);
      const view = drawGraph(box, graph, { title, showWeights: true });
      box.append(cost);
      return { box, cost, view };
    };
    const wrong = side('Wrong rule: only the last vertex');
    const right = side('Prim: the whole network');
    area.replaceChildren(control.element, html('div', { class: 'pair' }, wrong.box, right.box), message);

    function update(position) {
      const walkLaid = walk.slice(0, position).map((s) => s.laid);
      const primLaid = days.slice(0, position).map((d) => d.laid);
      const step = walk[position];
      const day = days[position];
      paintNetwork(wrong.view, graph, 0, walkLaid, step ? step.options : [], step ? step.laid : null);
      paintNetwork(right.view, graph, 0, primLaid, day ? day.candidates : [], day ? day.laid : null);
      const soFar = (laid, today) => sumOf(today ? [...laid, today] : laid);
      const wrongCost = soFar(walkLaid, step && step.laid);
      const rightCost = soFar(primLaid, day && day.laid);
      wrong.cost.textContent = `Cost: ${wrongCost}`;
      right.cost.textContent = `Cost: ${rightCost}`;

      message.className = 'message';
      if (!day) {
        message.className = 'message message--good';
        message.textContent = `Both rules connect all ${graph.n} vertices with ${primLaid.length} edges, but the wrong rule pays ${wrongCost} and Prim pays ${rightCost}.`;
        onFinished();
      } else if (step.laid.w !== day.laid.w || edgeIndex(graph, step.laid.u, step.laid.v) !== edgeIndex(graph, day.laid.u, day.laid.v)) {
        message.textContent = `Day ${position + 1}: the wrong rule stands at ${step.at} and compares only ${step.options.map(cable).join(', ')}. It lays ${cable(step.laid)}. Prim compares ${day.candidates.map(cable).join(', ')} and lays ${cable(day.laid)}.`;
      } else {
        message.textContent = `Day ${position + 1}: both rules lay ${cable(day.laid)}.`;
      }
    }
    control.start();
  }
  show(0, CAMPUS);
}

function questionsStage4() {
  const days = crewDays(CAMPUS);
  const isLaid = (day, u, v) => edgeIndex(CAMPUS, day.laid.u, day.laid.v) === edgeIndex(CAMPUS, u, v);
  const weight = (u, v) => CAMPUS.edges[edgeIndex(CAMPUS, u, v)][2];
  const option = (day, u, v, why) => ({ text: cable({ u, v, w: weight(u, v) }), correct: isLaid(day, u, v), why });
  const lastDay = days[days.length - 1];
  const wrongCost = sumOf(nearestNeighbourWalk(CAMPUS).map((s) => s.laid));
  return [
    {
      text: `The connected buildings of the campus are ${networkOf(days[1].before)}, and building ${days[1].newest} joined last. Which cable does Prim lay next?`,
      options: [
        option(days[1], 0, 1, `The cables that lead out are ${days[1].candidates.map(cable).join(', ')}. This one is the cheapest.`),
        option(days[1], 2, 1, 'This is the cheapest cable at building 2, but Prim compares the cables at all connected buildings, and building 0 has a cheaper one.'),
        option(days[1], 5, 6, 'It is the cheapest cable of the campus, but it does not lead out of the network: neither 5 nor 6 is connected yet.'),
      ],
    },
    {
      text: `On day 3 the network is ${networkOf(days[2].before)}. The cable 1–2 costs ${weight(1, 2)}, but the crew lays ${cable(days[2].laid)}. Why not 1–2?`,
      options: [
        { text: 'Both of its ends are already connected.', correct: true, why: 'It does not lead out. It would close the cycle 0–1–2–0 and connect nothing new.' },
        { text: 'It has to wait for a later day.', correct: false, why: 'Its ends stay connected forever, so it can never lead out again. It is out for good.' },
        { text: 'The crew is not at building 2 any more.', correct: false, why: 'It does not matter where the crew worked last. Prim compares cables at every connected building.' },
      ],
    },
    {
      text: `Cable 5–6 is the cheapest of the campus (${weight(5, 6)}). The crew starts at building 0. When does it lay 5–6?`,
      options: [
        { text: `On the last day, day ${days.length}`, correct: isLaid(lastDay, 5, 6), why: '5–6 leads out only after building 5 has joined, and that happens on the day before.' },
        { text: 'On the first day, day 1', correct: isLaid(days[0], 5, 6), why: 'On day 1 only cables at building 0 lead out of the network. 5–6 is far away from it.' },
        { text: 'Never, it is not in the tree', correct: false, why: 'It is in the tree. Go to the finished network above and look at buildings 5 and 6.' },
      ],
    },
    {
      text: `Going to the nearest neighbour of the last vertex costs ${wrongCost} on the campus, and Prim costs ${lastDay.after.total}. What goes wrong?`,
      options: [
        { text: 'It ignores cheaper cables at earlier buildings.', correct: true, why: 'On day 2 it does not see 0–1 (4), because it looks only at building 2.' },
        { text: 'It closes a cycle and wastes a cable.', correct: false, why: 'It only goes to buildings that are not connected yet, so it never closes a cycle.' },
        { text: 'It lays more cables than Prim does.', correct: false, why: `Both rules lay ${days.length} cables. The wrong rule pays more for one of them.` },
      ],
    },
  ];
}

// ---------- The six stages ----------

// tasks: what the learner must do, besides the questions, to pass the stage.
// render(root, taskDone) calls taskDone(i) when task number i is done.
const STAGES = [
  { name: 'Graphs', title: 'From a map to a graph', render: renderStage1, questions: questionsStage1, tasks: [] },
  { name: 'Spanning trees', title: 'Connect everything, waste nothing', render: renderStage2, questions: questionsStage2, tasks: ['Build a spanning tree'] },
  { name: 'Cheapest tree', title: 'The cheapest spanning tree', render: renderStage3, questions: questionsStage3, tasks: ['Build a spanning tree and compare it with the cheapest'] },
  { name: 'Prim\'s idea', title: 'Grow one tree', render: renderStage4, questions: questionsStage4, tasks: ['Follow the crew to the end and compare the two rules'] },
  {
    name: 'Step by step',
    title: 'Run the algorithm yourself',
    render: renderStage5,
    questions: questionsStage5,
    tasks: ['Watch one run to the end', 'Finish one run in which you choose the vertices', 'Run Prim from every start vertex'],
  },
  { name: 'The program', title: 'From idea to program', render: renderStage6, questions: questionsStage6, tasks: ['Follow the program to the last pop'] },
];

// ---------- Progress ----------

const STORAGE_KEY = 'prim-app-progress';

function emptyProgress() {
  // firstTry[stage][question]: was the first answer right? (for the score)
  return { current: 0, passed: STAGES.map(() => false), firstTry: STAGES.map(() => ({})) };
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.passed.length === STAGES.length && saved.firstTry.length === STAGES.length
      && Number.isInteger(saved.current)) return saved;
  } catch { /* storage is blocked or damaged: start again */ }
  return emptyProgress();
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch { /* storage is blocked: progress lasts until the page is closed */ }
}

let progress = loadProgress();

// Stage 0 is always open; every other stage needs all stages before it.
const isOpen = (index) => index >= 0 && index < STAGES.length && progress.passed.slice(0, index).every(Boolean);

// ---------- Check questions ----------

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Decides the place of the right answer in each question. The places are dealt
// out in rounds, so the right answers are always spread over the places.
function mixOptions(questions) {
  let places = [];
  return questions.map((question) => {
    const count = question.options.length;
    if (!places.some((p) => p < count)) places = shuffled(question.options.map((_, i) => i));
    const place = places.splice(places.findIndex((p) => p < count), 1)[0];
    const options = shuffled(question.options.filter((o) => !o.correct));
    options.splice(place, 0, question.options.find((o) => o.correct));
    return { ...question, options };
  });
}

function renderQuestion(question, number, onAnswer) {
  const feedback = html('p', { class: 'feedback', 'aria-live': 'polite' });
  const options = html('div', { class: 'options' });
  let solved = false;

  for (const option of question.options) {
    const mark = html('span', { class: 'mark', 'aria-hidden': 'true' });
    // aria-disabled, not disabled: a disabled button would lose the keyboard focus.
    const element = button('', 'option', () => {
      if (solved || element.getAttribute('aria-disabled') === 'true') return;
      element.setAttribute('aria-disabled', 'true');
      element.classList.add(option.correct ? 'is-right' : 'is-wrong');
      mark.textContent = option.correct ? '✓' : '✗';
      feedback.replaceChildren(
        html('strong', {}, option.correct ? '✓ Correct. ' : '✗ Not this one. '),
        option.why + (option.correct ? '' : ' Try again.'),
      );
      if (option.correct) {
        solved = true;
        for (const other of options.children) other.setAttribute('aria-disabled', 'true');
      }
      onAnswer(option.correct);
    });
    element.append(mark, html('span', {}, option.text));
    options.append(element);
  }
  return html('section', { class: 'question' }, html('h3', {}, `${number}. ${question.text}`), options, feedback);
}

// ---------- The page ----------

function renderNav() {
  const nav = document.getElementById('stage-nav');
  nav.replaceChildren(...STAGES.map((stage, i) => {
    const open = isOpen(i);
    const passed = progress.passed[i];
    const item = button('', '', () => {
      if (isOpen(i)) goTo(i);
    });
    item.append(
      html('span', { class: 'stage-dot' }, passed ? '✓' : String(i + 1)),
      html('span', { class: 'stage-name' }, stage.name),
      html('span', { class: 'stage-state' }, passed ? 'done' : open ? 'open' : 'locked'),
    );
    if (!open) item.setAttribute('aria-disabled', 'true');
    if (i === progress.current) item.setAttribute('aria-current', 'step');
    return html('li', { class: `${open ? 'is-open' : ''} ${passed ? 'is-passed' : ''}` }, item);
  }));
}

function renderStage() {
  const index = progress.current;
  const stage = STAGES[index];
  const root = document.getElementById('stage');
  const heading = html('h1', { tabindex: '-1' }, `${index + 1}. ${stage.title}`);
  root.replaceChildren(heading);

  const taskDone = stage.tasks.map(() => false);
  let solved = 0;
  let updateGate = () => {};
  stage.render(root, (task = 0) => {
    taskDone[task] = true;
    updateGate();
  });

  const questions = mixOptions(stage.questions());
  const check = html('section', { class: 'check' }, html('h2', {}, 'Check yourself'));
  const firstTry = progress.firstTry[index];
  questions.forEach((question, q) => {
    check.append(renderQuestion(question, q + 1, (correct) => {
      if (!(q in firstTry)) firstTry[q] = correct;
      if (correct) solved++;
      saveProgress();
      updateGate();
    }));
  });

  const todo = html('ul', { 'aria-live': 'polite' });
  const next = button('', 'button button--main', () => {
    if (isOpen(index + 1)) goTo(index + 1);
  });
  if (index + 1 < STAGES.length) next.textContent = `Go to stage ${index + 2}: ${STAGES[index + 1].name}`;
  else next.hidden = true;
  check.append(html('div', { class: 'gate' }, todo, next));
  root.append(check);

  updateGate = () => {
    if (!progress.passed[index] && taskDone.every(Boolean) && solved === questions.length) {
      progress.passed[index] = true;
      saveProgress();
      renderNav();
    }
    next.setAttribute('aria-disabled', String(!progress.passed[index]));
    const line = (done, text) => html('li', {}, `${done ? '✓' : '○'} ${text}`);
    if (progress.passed[index]) {
      const right = Object.values(firstTry).filter(Boolean).length;
      todo.replaceChildren(
        line(true, `Stage passed. Right on the first try: ${right} of ${questions.length}`),
        ...(index === STAGES.length - 1 ? [line(true, 'You have finished all six stages.')] : []),
      );
    } else {
      todo.replaceChildren(
        ...stage.tasks.map((task, i) => line(taskDone[i], task)),
        line(solved === questions.length, `Answer the questions (${solved} of ${questions.length})`),
      );
    }
  };
  updateGate();
}

function goTo(index) {
  progress.current = index;
  saveProgress();
  renderNav();
  renderStage();
  window.scrollTo(0, 0);
  document.querySelector('#stage h1').focus({ preventScroll: true });
}

// The first click asks, the second click erases.
const resetButton = document.getElementById('reset');
resetButton.addEventListener('click', () => {
  if (resetButton.dataset.sure) {
    progress = emptyProgress();
    goTo(0);
    delete resetButton.dataset.sure;
    resetButton.textContent = 'Reset progress';
  } else {
    resetButton.dataset.sure = 'yes';
    resetButton.textContent = 'Click again to erase everything';
  }
});
resetButton.addEventListener('blur', () => {
  delete resetButton.dataset.sure;
  resetButton.textContent = 'Reset progress';
});

if (!isOpen(progress.current)) progress.current = 0;
renderNav();
renderStage();
