// player.js -- stage 5: Prim step by step, with Back, Next and the arrow keys.
// Everything it shows comes from the snapshots that prim() records (onStep).
// Loaded before stages.js; its functions use the helpers there when they run.
'use strict';

const GRAPH_H = { // graph H of the slides
  n: 10,
  edges: [[0, 1, 7], [0, 2, 4], [0, 3, 9], [1, 3, 3], [2, 3, 6], [1, 4, 12],
    [3, 4, 5], [3, 5, 8], [2, 5, 13], [4, 6, 10], [5, 6, 2], [4, 7, 14],
    [6, 7, 11], [6, 8, 15], [5, 8, 16], [7, 9, 1], [8, 9, 17], [6, 9, 18]],
  pos: [[55, 210], [190, 65], [190, 355], [260, 210], [390, 65], [390, 355],
    [470, 210], [590, 65], [590, 355], [675, 210]],
  width: 755,
  height: 420,
};

const GRAPH_TIES = { // the slides' graph with equal weights (test T4)
  n: 5,
  edges: [[0, 1, 9], [0, 2, 5], [0, 3, 2], [1, 3, 6], [1, 4, 5], [2, 3, 4], [2, 4, 5], [3, 4, 4]],
  pos: [[80, 200], [365, 50], [365, 350], [365, 200], [650, 200]],
  width: 730,
  height: 400,
};

const show = (key) => (key === Infinity ? '∞' : String(key));
const pairText = (pair) => `(${show(pair.key)},${pair.vertex})`;

// Records one run of prim(). On equal keys prim() takes the smaller vertex
// number. If the learner has chosen another of the equal vertices, the run must
// follow that choice: we give the chosen vertices the smallest numbers, run the
// same prim(), and put the real numbers back into the snapshots.
function recordRun(graph, start, choices = []) {
  const steps = [];
  const all = Array.from({ length: graph.n }, (_, v) => v);
  const real = [...choices, ...all.filter((v) => !choices.includes(v))]; // new number -> real
  const renumbered = all.map((v) => real.indexOf(v));                    // real -> new number
  const edges = graph.edges.map(([u, v, w]) => [renumbered[u], renumbered[v], w]);

  const pair = (p) => ({ ...p, vertex: real[p.vertex] });
  const edge = (e) => ({ ...e, u: real[e.u], v: real[e.v] });
  const array = (values) => renumbered.map((x) => values[x]);
  prim(primInput({ n: graph.n, edges }), renumbered[start], (step) => steps.push({
    ...step,
    pop: pair(step.pop),
    edge: step.edge && edge(step.edge),
    pushed: step.pushed.map(pair),
    mst: step.mst.map(edge),
    candidates: step.candidates.map(edge),
    queue: step.queue.map(pair),
    key: array(step.key),
    parent: array(step.parent).map((p) => (p === -1 ? -1 : real[p])),
    inTree: array(step.inTree),
  }));
  return steps;
}

// All steps of one run: the state before the first pop, then one per pop.
function buildSteps(graph, start, choices = []) {
  const steps = recordRun(graph, start, choices);

  const code = primCode();
  const firstRoot = code.findIndex((line) => line.tag === 'root');
  const isRoot = (line) => code[line - 1].tag === 'root';
  const setup = []; // the lines that run before the first pop (not the header)
  code.forEach((line, i) => {
    if ((i > 0 && i < firstRoot && line.text.trim() !== '') || line.tag === 'root') setup.push(i + 1);
  });

  const n = graph.n;
  const before = {
    pop: null,
    stale: false,
    edge: null,
    pushed: [{ key: 0, vertex: start }],
    mst: [],
    total: 0,
    candidates: [],
    key: Array.from({ length: n }, (_, v) => (v === start ? 0 : Infinity)),
    parent: new Array(n).fill(-1),
    inTree: new Array(n).fill(false),
    queue: [{ key: 0, vertex: start, outdated: false }],
    lines: setup,
  };
  // prim() reports the lines of the start together with the first pop.
  steps[0].lines = steps[0].lines.filter((line) => !isRoot(line));
  return [before, ...steps];
}

// What the new vertex offers to each neighbour, in the order of the program.
function describeOffers(graph, previous, step) {
  const u = step.pop.vertex;
  const key = [...previous.key];
  return primInput(graph).adj[u].map(({ to, w }) => {
    const name = `${u}–${to} (${w})`;
    if (step.inTree[to]) return `${name}: ${to} is already in the tree, skip.`;
    if (w >= key[to]) return `${name}: ${w} is not less than key[${to}] = ${key[to]}, keep.`;
    const old = show(key[to]);
    key[to] = w;
    return `${name}: ${w} < ${old}, so key[${to}] = ${w}. Push (${w},${to}).`;
  });
}

function describeStep(graph, start, previous, step) {
  if (!step.pop) {
    return [
      html('h3', {}, 'Before the first pop'),
      html('p', {}, `No vertex is in the tree yet. The start vertex ${start} gets key 0, so it will come out of the queue first. All other keys are ∞, because no offer has been made. The queue holds one pair, (0,${start}).`),
    ];
  }
  const u = step.pop.vertex;
  if (step.stale) {
    return [
      html('h3', {}, `Pop ${pairText(step.pop)}: stale, skip`),
      html('p', {}, `Vertex ${u} joined the tree earlier with key ${step.key[u]}. This older pair has no use any more. Nothing changes.`),
    ];
  }
  return [
    html('h3', {}, `Pop ${pairText(step.pop)}: vertex ${u} joins`),
    html('p', {}, step.edge
      ? `It has the smallest key in the queue. It joins through the edge ${cable(step.edge)}. Then it makes offers to its neighbours:`
      : 'The start vertex joins without an edge. Then it makes offers to its neighbours:'),
    html('ul', { class: 'offers' }, ...describeOffers(graph, previous, step).map((text) => html('li', {}, text))),
  ];
}

// ---------- The learner chooses the next vertex ----------

const andList = (items) => (items.length < 2 ? items.join('')
  : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

// Judges a choice. state: the step before the choice; last: the vertex that
// joined last, or null. Returns { right, reasons: [text, ...] }.
function judgeChoice(graph, state, last, v) {
  const outside = state.key.map((_, x) => x).filter((x) => !state.inTree[x]);
  const smallest = Math.min(...outside.map((x) => state.key[x]));
  const best = outside.filter((x) => state.key[x] === smallest);
  const bestText = best.length === 1 ? `vertex ${best[0]} has key` : `vertices ${andList(best)} have key`;

  const edgeText = (x) => `${state.parent[x]}–${x} (${state.key[x]})`;

  // Is v the nearest outside neighbour of the vertex that joined last?
  const near = graph.edges
    .filter(([a, b]) => (a === last && !state.inTree[b]) || (b === last && !state.inTree[a]))
    .map(([a, b, w]) => ({ x: a === last ? b : a, w }));
  const nearest = Math.min(...near.map((e) => e.w));
  const isNearest = near.some((e) => e.x === v && e.w === nearest);

  if (state.inTree[v]) {
    return { right: false, reasons: [`Vertex ${v} is already in the tree. The next vertex must come from outside, so choose a white one.`] };
  }
  if (state.key[v] === smallest) {
    // Right vertex, but the nearest-neighbour rule would use another edge.
    const other = last === null ? -1 : edgeIndex(graph, last, v);
    const note = isNearest && state.parent[v] !== last && graph.edges[other][2] > smallest
      ? [`Look at the edge: ${v} joins through ${edgeText(v)}, not through ${last}–${v} (${graph.edges[other][2]}). Going on from the last vertex ${last} would pay more. That is the “nearest neighbour” trap of stage 4.`]
      : [];
    if (best.length === 1) return { right: true, reasons: note };
    return {
      right: true,
      reasons: [...note, `${best.length === 2 ? 'Both' : 'All of'} ${andList(best)} have key ${smallest}, so each of them is a right choice. ${v === best[0]
        ? 'The program would choose the same one, because it takes the smaller number.'
        : `The program would take the smaller number, ${best[0]}. Your choice leads to the same total weight.`}`],
    };
  }
  if (state.key[v] === Infinity) {
    return {
      right: false,
      reasons: [last === null
        ? `The key of ${v} is ∞. The tree is still empty, and only the start vertex ${best[0]} has key 0.`
        : `The key of ${v} is ∞: no edge leads from the tree to ${v} yet, so it cannot join now.`],
    };
  }

  const reasons = [`Vertex ${v} has key ${state.key[v]}, but ${bestText} ${smallest}, which is smaller. The cheapest edge that leads out of the tree is ${best.map(edgeText).join(' or ')}, not ${edgeText(v)}.`];
  if (isNearest) {
    reasons.push(`This is the “nearest neighbour” trap of stage 4: ${v} is the nearest neighbour of ${last}, the vertex that joined last. Prim compares the edges at all tree vertices, not only at the last one.`);
  }
  return { right: false, reasons };
}

function paintStep(view, graph, step) {
  const isIn = (list, i) => list.some((e) => edgeIndex(graph, e.u, e.v) === i);
  graph.edges.forEach(([u, v], i) => {
    if (step.edge && isIn([step.edge], i)) view.setEdge(i, 'chosen', 'added');
    else if (isIn(step.mst, i)) view.setEdge(i, 'tree');
    else if (isIn(step.candidates, i)) view.setEdge(i, 'candidate');
    else if (step.inTree[u] && step.inTree[v]) view.setEdge(i, 'inside');
    else view.setEdge(i, 'plain');
  });
  for (let v = 0; v < graph.n; v++) {
    if (step.inTree[v]) view.setVertex(v, 'tree', '✓', `Vertex ${v}, in the tree`);
    else view.setVertex(v, 'plain', `key ${show(step.key[v])}`, `Vertex ${v}, key ${step.key[v] === Infinity ? 'infinity' : step.key[v]}`);
  }
}

function queueList(step) {
  if (step.queue.length === 0) return html('p', { class: 'queue-empty' }, 'empty');
  return html('ol', { class: 'queue' }, ...step.queue.map((pair, i) => {
    const isNew = step.pushed.some((p) => p.key === pair.key && p.vertex === pair.vertex);
    const notes = [i === 0 ? 'next' : '', isNew ? 'new' : '', pair.outdated ? 'outdated' : ''].filter(Boolean);
    return html('li', { class: `${i === 0 ? 'is-next' : ''} ${pair.outdated ? 'is-outdated' : ''}` },
      html('span', { class: 'pair-text' }, pairText(pair)),
      html('span', { class: 'pair-note' }, notes.join(', ')));
  }));
}

function arraysTable(graph, step) {
  const changed = (v) => step.pushed.some((p) => p.vertex === v);
  const row = (name, value, marks) => html('tr', {},
    html('th', { scope: 'row' }, name),
    ...Array.from({ length: graph.n }, (_, v) => {
      const cell = html('td', { class: step.inTree[v] ? 'is-in-tree' : '' }, value(v));
      if (marks && changed(v)) {
        cell.classList.add('is-changed');
        cell.append(html('span', { class: 'changed-mark' }, 'new'));
      }
      return cell;
    }));
  return html('div', { class: 'table-box', tabindex: '0', role: 'group', 'aria-label': 'Arrays of the program' },
    html('table', { class: 'arrays' },
      html('thead', {}, html('tr', {}, html('th', { scope: 'col' }, 'v'),
        ...Array.from({ length: graph.n }, (_, v) => html('th', { scope: 'col' }, String(v))))),
      html('tbody', {},
        row('key', (v) => show(step.key[v]), true),
        row('parent', (v) => String(step.parent[v]), false),
        row('inTree', (v) => (step.inTree[v] ? '✓ true' : 'false'), false))));
}

// The code of prim(), with the lines of the current step marked.
function codeView() {
  const lines = primCode().map((line, i) => html('div', { class: 'code-line' },
    html('span', { class: 'code-mark', 'aria-hidden': 'true' }),
    html('span', { class: 'code-number' }, String(i + 1)),
    html('code', {}, line.text || ' ')));
  const element = html('div', { class: 'code', tabindex: '0', role: 'group', 'aria-label': 'Code of prim(); marked lines ran in this step' }, ...lines);
  return {
    element,
    mark(numbers) {
      lines.forEach((line, i) => {
        const ran = numbers.includes(i + 1);
        line.classList.toggle('is-running', ran);
        line.querySelector('.code-mark').textContent = ran ? '▶' : '';
      });
      // Scroll inside the box only, so that the page does not jump.
      const first = lines[numbers[0] - 1];
      const last = lines[numbers[numbers.length - 1] - 1];
      const top = first.offsetTop - 8;
      const bottom = last.offsetTop + last.offsetHeight + 8;
      if (top < element.scrollTop || bottom > element.scrollTop + element.clientHeight) {
        element.scrollTop = top;
      }
    },
  };
}

// Runs Prim from every vertex and lists the results.
function compareStarts(graph) {
  const weights = graph.edges.map((e) => e[2]);
  const allDifferent = new Set(weights).size === weights.length;
  const name = (e) => edgeIndex(graph, e.u, e.v);
  const treeOf = (mst) => mst.map(name).sort((a, b) => a - b).join(' ');
  const runs = Array.from({ length: graph.n }, (_, s) => ({ s, ...prim(primInput(graph), s) }));
  const sameTotal = runs.every((run) => run.total === runs[0].total);
  const sameTree = runs.every((run) => treeOf(run.mst) === treeOf(runs[0].mst));
  return html('div', {},
    table(['Start', 'Edges in the order they are added', 'Total weight'],
      runs.map((run) => [run.s, run.mst.map((e) => `${e.u}–${e.v}`).join(', '), run.total])),
    html('p', { class: 'message message--good' },
      sameTotal ? `✓ The order changes, but the total weight is ${runs[0].total} from every start vertex. ` : 'The totals differ. ',
      sameTree ? 'Even the edges are the same.' : 'The edges are not always the same.'),
    html('p', {}, allDifferent
      ? 'All weights in this graph are different, so it has only one MST. '
      : 'Some weights in this graph are equal. ', 'In a graph with equal weights, another start vertex may give another tree, but the total weight is still the same.'));
}

// Calls handle(key) for keys pressed anywhere on the page, except where they
// already have a job. handle returns true if it used the key. The listener
// removes itself when element has left the page (the learner changed the stage).
function listenToKeys(element, handle) {
  document.addEventListener('keydown', function onKey(event) {
    if (!element.isConnected) {
      document.removeEventListener('keydown', onKey);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target.closest('select, input, textarea, .table-box')) return;
    if (handle(event.key)) event.preventDefault();
  });
}

function renderStage5(root, taskDone) {
  const graphs = [['Campus', CAMPUS], ['Graph H', GRAPH_H], ['Graph W', GRAPH_W], ['Equal weights', GRAPH_TIES]];
  const [WATCH, CHOOSE, COMPARE] = [0, 1, 2]; // the tasks of this stage, see STAGES

  root.append(
    html('p', {}, 'Now the crew\'s work becomes a program. The program does not search all edges again every day. It remembers one number for each vertex outside the tree and keeps its choices in a queue.'),
    termList([
      ['key[v]', 'The best offer to v so far: the weight of the cheapest edge found between the tree and v. ∞ means no offer yet. It is the weight of one edge, not a distance from the start. Only the start vertex is special: its key is set to 0, so that it comes first.'],
      ['parent[v]', 'The tree vertex at the other end of that edge. −1 means none.'],
      ['Priority queue', 'A waiting list of pairs (key, vertex) that always gives out the pair with the smallest key first. Taking a pair out is called a pop, putting one in is a push.'],
      ['Outdated pair', 'When v gets a better offer, a new pair is pushed and the old one stays in the queue. When an old pair comes out later, v is already in the tree: the pair is stale and is skipped.'],
    ]),
    html('p', {}, 'First watch the program: use Next and Back, or the → and ← keys. Then choose the vertices yourself: click the vertex that joins next, or type its number.'),
  );

  // Controls
  const graphButtons = graphs.map(([name], i) => button(name, 'button', () => load(i, 0)));
  const modeButtons = [['Watch the program', false], ['Choose the vertices yourself', true]].map(([name, choosing]) =>
    button(name, 'button', () => {
      choiceMode = choosing;
      load(graphIndex, Number(startSelect.value));
    }));
  const startSelect = html('select', { id: 'start-vertex' });
  startSelect.addEventListener('change', () => load(graphIndex, Number(startSelect.value)));
  root.append(html('div', { class: 'lab-tools player-setup' }, ...modeButtons));
  root.append(html('div', { class: 'lab-tools player-setup' }, ...graphButtons,
    html('label', { for: 'start-vertex' }, 'Start vertex'), startSelect));

  const stepBar = html('div', { class: 'player-steps' });
  const picture = html('div');
  const queueBox = html('div');
  const arraysBox = html('div');
  const explanation = html('div', { class: 'player-explanation', 'aria-live': 'polite' });
  const treeBox = html('div');
  const code = codeView();
  root.append(html('div', { class: 'player' },
    html('div', { class: 'lab-picture' }, stepBar, picture, html('h3', {}, 'Priority queue, smallest first'), queueBox,
      html('h3', {}, 'Arrays'), arraysBox),
    html('div', { class: 'panel' }, explanation, treeBox, html('h3', {}, 'Code that ran in this step'), code.element)));

  const startsBox = html('div');
  root.append(
    html('h2', {}, 'Does the start vertex matter?'),
    html('p', {}, 'Choose another start vertex above and run the same graph again. Then let the program try every start vertex.'),
    html('div', { class: 'lab-tools' }, button('Run Prim from every start vertex', 'button button--main', () => {
      startsBox.replaceChildren(compareStarts(graphs[graphIndex][1]));
      taskDone(COMPARE);
    })),
    startsBox,
  );

  let graphIndex = -1;
  let choiceMode = false;
  let control = null; // Back and Next, only while watching
  let choose = null;  // choose(v), only while the learner chooses

  function load(index, start) {
    const graph = graphs[index][1];
    if (index !== graphIndex) {
      graphIndex = index;
      graphButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
      startSelect.replaceChildren(...Array.from({ length: graph.n }, (_, v) => html('option', { value: v }, String(v))));
      startsBox.replaceChildren();
    }
    startSelect.value = String(start);
    modeButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(choiceMode === (i === 1))));
    control = null;
    choose = null;

    picture.replaceChildren();
    const view = drawGraph(picture, graph, {
      title: `${graphs[index][0]}, Prim from vertex ${start}`,
      showWeights: true,
      onVertex: choiceMode ? (v) => choose(v) : null,
    });
    drawLegend(picture, [['tree', 'in the tree'], ['chosen', 'added in this step'], ['candidate', 'candidate: leads out'], ['inside', 'both ends in the tree'], ['plain', 'not reached yet']]);

    if (choiceMode) startChoosing(graph, start, view);
    else startWatching(graph, start, view);
  }

  // Shows everything about a step except the explanation.
  function showStep(graph, view, step, hideAnswer) {
    paintStep(view, graph, step);
    treeBox.replaceChildren(html('ul', { class: 'state-list' },
      html('li', {}, html('strong', {}, 'Tree: '), step.mst.map(cable).join(', ') || 'no edges', `. Weight ${step.total}.`),
      html('li', {}, html('strong', {}, 'Candidates: '), hideAnswer
        ? 'the dashed edges in the picture.'
        : `${step.candidates.map(cable).join(', ') || 'none'}.`)));
    queueBox.replaceChildren(hideAnswer
      ? html('p', { class: 'queue-empty' }, 'Hidden while you choose: its first pair would tell you the answer. Use the keys.')
      : queueList(step));
    arraysBox.replaceChildren(arraysTable(graph, step));
    code.mark(step.lines);
  }

  function startWatching(graph, start, view) {
    const steps = buildSteps(graph, start);
    const counter = html('span', { class: 'player-counter' });
    control = stepper(steps.length - 1, 'Back', 'Next', (position) => {
      const step = steps[position];
      counter.textContent = position === 0 ? `Start, before pop 1 of ${steps.length - 1}` : `Pop ${position} of ${steps.length - 1}`;
      showStep(graph, view, step, false);
      explanation.replaceChildren(...describeStep(graph, start, steps[position - 1], step));
      if (position === steps.length - 1) {
        explanation.append(html('p', { class: 'message message--good' }, `✓ The queue is empty and the program ends. The MST has ${step.mst.length} edges and weight ${step.total}.`));
        taskDone(WATCH);
      }
    });
    stepBar.replaceChildren(control.element, counter);
    control.start();
  }

  function startChoosing(graph, start, view) {
    const choices = [];       // vertices in the order in which they joined
    let rightFirstTry = 0;
    let missed = false;       // was there a wrong choice since the last join?
    let state = buildSteps(graph, start)[0];
    const counter = html('span', { class: 'player-counter' });
    stepBar.replaceChildren(
      html('div', { class: 'lab-tools' }, button('Start again', 'button', () => load(graphIndex, start))), counter);

    const updateCounter = () => {
      counter.textContent = `In the tree: ${choices.length} of ${graph.n}. Right on the first try: ${rightFirstTry}`;
    };
    const question = () => html('p', { class: 'question-line' }, 'Which vertex joins next?');

    showStep(graph, view, state, true);
    updateCounter();
    explanation.replaceChildren(
      html('h3', {}, 'Your turn'),
      html('p', {}, `You are the program now. The start vertex is ${start}. It has key 0, and all other keys are ∞.`),
      html('p', {}, 'Click a vertex, or type its number. With the Tab key you can move to a vertex and press Enter.'),
      question());

    choose = (v) => {
      if (choices.length === graph.n) return; // finished
      const last = choices.length > 0 ? choices[choices.length - 1] : null;
      const verdict = judgeChoice(graph, state, last, v);
      paintStep(view, graph, state); // removes the ✗ of an earlier wrong choice

      if (!verdict.right) {
        missed = true;
        if (state.inTree[v]) view.setVertex(v, 'tree', '✗', `Vertex ${v}, in the tree`);
        else view.setVertex(v, 'plain', `✗ key ${show(state.key[v])}`, `Vertex ${v}, key ${state.key[v] === Infinity ? 'infinity' : state.key[v]}`);
        explanation.replaceChildren(
          html('h3', {}, `✗ Not vertex ${v}`),
          ...verdict.reasons.map((text) => html('p', { class: 'message message--wrong' }, text)),
          html('p', { class: 'question-line' }, 'Try again: which vertex joins next?'));
        return;
      }

      if (!missed) rightFirstTry++;
      missed = false;
      choices.push(v);
      // The same prim() runs again and follows the learner's choices.
      const steps = buildSteps(graph, start, choices);
      const now = steps.findIndex((step) => step.pop && !step.stale && step.pop.vertex === v);
      const skipped = [];
      for (let i = now - 1; steps[i].stale; i--) skipped.unshift(pairText(steps[i].pop));
      state = steps[now];
      const finished = choices.length === graph.n;

      showStep(graph, view, state, !finished);
      updateCounter();
      explanation.replaceChildren(
        html('p', { class: 'message message--good' }, `✓ Right. ${verdict.reasons.join(' ')}`),
        ...(skipped.length > 0 ? [html('p', {}, `Before this, the program popped ${andList(skipped)} and skipped ${skipped.length === 1 ? 'it' : 'them'} as stale.`)] : []),
        ...describeStep(graph, start, steps[now - 1], state),
        finished
          ? html('p', { class: 'message message--good' }, `✓ Finished: all ${graph.n} vertices are in the tree, and its weight is ${state.total}. You were right on the first try for ${rightFirstTry} of ${graph.n} vertices. ${state.queue.length > 0 ? 'Every pair left in the queue is outdated and will be skipped.' : ''}`)
          : question());
      if (finished) taskDone(CHOOSE);
    };
  }

  // Arrow keys while watching, number keys while choosing.
  listenToKeys(stepBar, (key) => {
    if (control && key === 'ArrowRight') control.by(1);
    else if (control && key === 'ArrowLeft') control.by(-1);
    else if (choose && /^[0-9]$/.test(key) && Number(key) < graphs[graphIndex][1].n) choose(Number(key));
    else return false;
    return true;
  });

  load(0, 0);
}

function questionsStage5() {
  const steps = buildSteps(CAMPUS, 0);
  const whenJoins = (v) => steps.find((step) => step.pop && !step.stale && step.pop.vertex === v);
  const after2 = whenJoins(2);
  const after3 = whenJoins(3);
  const before3 = steps[steps.indexOf(after3) - 1];
  const after4 = whenJoins(4);
  const changed = after3.pushed.map((p) => p.vertex).sort((a, b) => a - b);
  const total = after4 && steps[steps.length - 1].total;
  return [
    {
      text: `Campus graph from vertex 0: after vertex 2 has joined, key[4] = ${after2.key[4]}. What does this number mean?`,
      options: [
        { text: `The cheapest edge found so far from the tree to 4 costs ${after2.key[4]}.`, correct: true, why: `It is the edge ${after2.parent[4]}–4. An offer is always the weight of one edge, never the cost of a whole way.` },
        { text: `The way from the start vertex 0 to 4 costs ${after2.key[4]}.`, correct: false, why: `A key is not a distance. The way 0–2–4 costs ${after2.key[2]} + ${after2.key[4]}, but Prim never adds these numbers up.` },
        { text: `Vertex 4 will join the tree through an edge of cost ${after2.key[4]}.`, correct: false, why: `Not necessarily: a better offer may still come. Vertex 4 joins later through ${cable(after4.edge)}.` },
      ],
    },
    {
      text: 'Then vertex 3 joins and looks at its neighbours 1, 4 and 5. Which keys change?',
      options: [
        { text: 'key[4] and key[5]', correct: changed.join() === '4,5', why: `key[4] goes from ${show(before3.key[4])} to ${show(after3.key[4])} and key[5] from ${show(before3.key[5])} to ${show(after3.key[5])}. Vertex 1 is already in the tree.` },
        { text: 'key[1], key[4] and key[5]', correct: changed.join() === '1,4,5', why: 'Vertex 1 is already in the tree. The program skips it, and its key never changes again.' },
        { text: 'only key[5]', correct: changed.join() === '5', why: `Vertex 4 had an offer of ${show(before3.key[4])}, but the edge 3–4 costs only ${show(after3.key[4])}. That is a better offer.` },
      ],
    },
    {
      text: `Now the queue is ${after3.queue.map(pairText).join(' ')}. What happens at the next pop?`,
      options: [
        { text: `Vertex 4 joins through ${cable(after4.edge)}.`, correct: true, why: `${pairText(after3.queue[0])} has the smallest key, and parent[4] is ${after4.edge.u}.` },
        { text: `Vertex 4 joins through 2–4 (${after2.key[4]}).`, correct: false, why: `${pairText(after3.queue[1])} is outdated. The smaller pair ${pairText(after3.queue[0])} comes out first, and the old one is skipped later.` },
        { text: 'Vertex 5 joins, because it was added last.', correct: false, why: 'A priority queue does not care when a pair was added. It always gives out the smallest key.' },
      ],
    },
    {
      text: 'You run Prim on the campus graph from vertex 6 instead of vertex 0. What changes?',
      options: [
        { text: 'The order in which the edges are added', correct: true, why: `The tree now grows from the other side, but it ends with the same edges and weight ${total}.` },
        { text: 'The total weight of the finished tree', correct: false, why: `Prim always finds a minimum spanning tree, so the total is ${total} from every start vertex.` },
        { text: 'The set of edges in the finished tree', correct: false, why: 'All weights of the campus graph are different, so there is only one MST, and every start vertex leads to it.' },
      ],
    },
  ];
}
