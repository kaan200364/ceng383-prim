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

// ---------- Small graph helpers (for the lesson, not Prim) ----------

const edgeName = ([u, v]) => `${u}–${v}`;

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
    html('p', {}, 'Here is a smaller graph with 5 vertices. Choose edges until every vertex is connected to all the others, perhaps through other vertices, and no edge is wasted.'),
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
  drawLegend(picture, [['plain', 'not chosen'], ['tree', 'chosen'], ['loop', 'chosen, part of a loop']]);

  function update() {
    const { n, edges } = GRAPH_W;
    const list = edges.filter((_, i) => chosen.has(i));
    const state = describeChoice(GRAPH_W, list);

    edges.forEach((e, i) => {
      view.setEdge(i, !chosen.has(i) ? 'plain' : state.loopEdges.includes(e) ? 'loop' : 'tree');
    });
    for (let v = 0; v < n; v++) {
      view.setVertex(v, list.some(([a, b]) => a === v || b === v) ? 'tree' : 'plain');
    }

    const fact = (ok, name, value, mark) => html('li', {},
      html('span', { class: 'mark', 'aria-hidden': 'true' }, mark || (ok ? '✓' : '○')),
      html('span', {}, name),
      html('span', { class: 'value' }, value));
    const facts = html('ul', { class: 'facts' },
      fact(list.length === n - 1, 'Edges chosen', `${list.length} of ${n - 1}`),
      fact(!state.loop, 'Loops', state.loop ? 'yes' : 'none', state.loop ? '✗' : '✓'),
      fact(state.pieces.length === 1, 'Separate pieces', String(state.pieces.length)),
      html('li', {}, html('span'), html('span', {}, 'Total cost'), html('span', { class: 'value' }, String(state.cost))));

    let kind = '';
    let text;
    if (list.length === 0) {
      text = `Nothing is connected yet: ${n} vertices, ${n} separate pieces. Click an edge to choose it.`;
    } else if (state.loop) {
      kind = ' message--bad';
      text = `${state.loop.join('–')} is a loop. You can remove any one of its edges and lose no connection, so one of them is wasted money.`;
    } else if (!state.isSpanningTree) {
      text = `No loop so far. The pieces are ${state.pieces.map((p) => `{${p.join(', ')}}`).join(' ')}. Choose an edge that joins two different pieces.`;
    } else {
      kind = ' message--good';
      text = `✓ This is a spanning tree: ${n - 1} edges, one piece, no loop. It costs ${state.cost}. Can you build a different one?`;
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
      ['Cycle', 'A loop: a walk along different edges that ends where it began. In a cycle, one edge is always unnecessary.'],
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

// ---------- The six stages ----------

function renderComingSoon(text) {
  return (root) => root.append(
    html('p', {}, text),
    html('p', { class: 'message' }, 'This stage is not built yet.'),
  );
}

// task: something the learner must do before the stage counts as passed.
// questions: null while a stage is not built; such a stage cannot be passed.
const STAGES = [
  { name: 'Graphs', title: 'From a map to a graph', render: renderStage1, questions: questionsStage1 },
  { name: 'Spanning trees', title: 'Connect everything, waste nothing', render: renderStage2, questions: questionsStage2, task: 'Build a spanning tree' },
  { name: 'Cheapest tree', title: 'The cheapest spanning tree', render: renderComingSoon('Among all spanning trees, which one costs least?'), questions: null },
  { name: 'Prim\'s idea', title: 'Grow one tree', render: renderComingSoon('A simple rule that always finds the cheapest tree, and a tempting rule that does not.'), questions: null },
  { name: 'Step by step', title: 'Run the algorithm yourself', render: renderComingSoon('Prim\'s algorithm one step at a time.'), questions: null },
  { name: 'The program', title: 'From idea to program', render: renderComingSoon('How a computer finds the next edge quickly.'), questions: null },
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

  let taskDone = !stage.task;
  let solved = 0;
  let updateGate = () => {};
  stage.render(root, () => {
    if (taskDone) return;
    taskDone = true;
    updateGate();
  });
  if (!stage.questions) return;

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
    if (!progress.passed[index] && taskDone && solved === questions.length) {
      progress.passed[index] = true;
      saveProgress();
      renderNav();
    }
    next.setAttribute('aria-disabled', String(!progress.passed[index]));
    const line = (done, text) => html('li', {}, `${done ? '✓' : '○'} ${text}`);
    if (progress.passed[index]) {
      const right = Object.values(firstTry).filter(Boolean).length;
      todo.replaceChildren(line(true, `Stage passed. Right on the first try: ${right} of ${questions.length}`));
    } else {
      todo.replaceChildren(
        ...(stage.task ? [line(taskDone, stage.task)] : []),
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
