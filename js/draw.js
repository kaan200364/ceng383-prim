// draw.js -- draws a graph as SVG. It only draws: no algorithm, no lesson text.
//
// A graph for drawing is { n, edges: [[u, v, w], ...], pos: [[x, y], ...] }.
// The look of every edge type and vertex state is in style.css:
//   edge types:    plain, link, tree, candidate, chosen, inside, loop
//   vertex states: plain, selected, link, tree
'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgElement(name, attributes = {}, parent = null, text = null) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== null) element.textContent = text;
  if (parent) parent.append(element);
  return element;
}

// Makes an SVG group work like a button, for the mouse and the keyboard.
function makeClickable(group, label, action) {
  group.classList.add('is-clickable');
  group.setAttribute('role', 'button');
  group.setAttribute('tabindex', '0');
  group.setAttribute('aria-label', label);
  group.addEventListener('click', action);
  group.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); // Space must not scroll the page
      action();
    }
  });
}

// Options:
//   title        text for screen readers
//   showWeights  write the weight on every edge
//   names        building names; if given, the map view is available
//   onVertex(v)  called when vertex v is clicked
//   onEdge(i)    called when edge number i is clicked
// Returns { setVertex, setEdge, setMap }. These change the picture in place,
// so the keyboard focus is never lost.
function drawGraph(container, graph, options = {}) {
  const { title = 'Graph', showWeights = false, names = null, onVertex = null, onEdge = null } = options;
  const svg = svgElement('svg', {
    class: 'graph',
    viewBox: `0 0 ${graph.width} ${graph.height}`,
    role: 'group',
    'aria-label': title,
  }, container);

  if (names) drawGround(svg, graph);

  const edgeGroups = graph.edges.map(([u, v, w], i) => {
    const [x1, y1] = graph.pos[u];
    const [x2, y2] = graph.pos[v];
    const ends = { x1, y1, x2, y2 };
    const group = svgElement('g', { class: 'edge edge--plain' }, svg);
    for (const name of ['edge-focus', 'edge-focus-core', 'line', 'line-core']) {
      svgElement('line', { class: name, ...ends }, group);
    }
    const middle = `translate(${(x1 + x2) / 2} ${(y1 + y2) / 2})`;
    if (showWeights) {
      const label = svgElement('g', { class: 'edge-label', transform: middle }, group);
      svgElement('rect', { x: -17, y: -14, width: 34, height: 28, rx: 6 }, label);
      svgElement('text', {}, label, w);
    }
    svgElement('text', { class: 'edge-note', transform: middle, y: -22 }, group);
    if (onEdge) {
      svgElement('line', { class: 'edge-hit', ...ends }, group);
      makeClickable(group, `Edge ${u} to ${v}${showWeights ? `, cost ${w}` : ''}`, () => onEdge(i));
    }
    return group;
  });

  const vertexGroups = graph.pos.map(([x, y], v) => {
    const group = svgElement('g', { class: 'vertex vertex--plain', transform: `translate(${x} ${y})` }, svg);
    svgElement('circle', { class: 'vertex-focus', r: names ? 46 : 35 }, group);
    const circle = svgElement('g', { class: 'vertex-circle' }, group);
    svgElement('circle', { class: 'vertex-ring', r: 28 }, circle);
    svgElement('circle', { class: 'vertex-dot', r: 22 }, circle);
    svgElement('text', { class: 'vertex-number' }, circle, v);
    if (names) drawBuilding(group, names[v]);
    svgElement('text', { class: 'vertex-mark', x: 18, y: -22 }, group);
    if (onVertex) makeClickable(group, names ? `${names[v]}, number ${v}` : `Vertex ${v}`, () => onVertex(v));
    return group;
  });

  return {
    // label: optional new text for screen readers, for vertices whose state changes
    setVertex(v, state, mark = '', label = '') {
      const group = vertexGroups[v];
      group.classList.remove(...[...group.classList].filter((c) => c.startsWith('vertex--')));
      group.classList.add(`vertex--${state}`);
      group.querySelector('.vertex-mark').textContent = mark;
      if (onVertex && label) group.setAttribute('aria-label', label);
      else if (onVertex) group.setAttribute('aria-pressed', String(state === 'selected'));
    },
    setEdge(i, type, note = '') {
      const group = edgeGroups[i];
      group.classList.remove(...[...group.classList].filter((c) => c.startsWith('edge--')));
      group.classList.add(`edge--${type}`);
      group.querySelector('.edge-note').textContent = note;
      if (onEdge) group.setAttribute('aria-pressed', String(type !== 'plain'));
    },
    setMap(on) {
      svg.classList.toggle('graph--map', on);
    },
  };
}

function drawGround(svg, graph) {
  const ground = svgElement('g', { class: 'map-ground', 'aria-hidden': 'true' }, svg);
  svgElement('rect', { class: 'map-grass', width: graph.width, height: graph.height, rx: 12 }, ground);
  svgElement('ellipse', { class: 'map-pond', cx: 90, cy: 365, rx: 62, ry: 26 }, ground);
  for (const [x, y] of [[60, 60], [100, 40], [345, 25], [290, 250], [370, 150], [530, 150], [700, 225], [675, 240], [330, 395], [545, 390], [40, 310]]) {
    svgElement('circle', { class: 'map-tree', cx: x, cy: y, r: 12 }, ground);
  }
}

function drawBuilding(group, name) {
  const building = svgElement('g', { class: 'vertex-building' }, group);
  svgElement('rect', { class: 'wall', x: -30, y: -14, width: 60, height: 34 }, building);
  svgElement('polygon', { class: 'roof', points: '-36,-14 0,-36 36,-14' }, building);
  for (const x of [-21, -5, 11]) {
    svgElement('rect', { class: 'window', x, y: -5, width: 10, height: 12 }, building);
  }
  svgElement('text', { y: 38 }, building, name);
}

// A legend with the same classes as the drawing, so the two always agree.
// items: [[edge type, text], ...]; the type 'vertex' shows a vertex of the tree
function drawLegend(container, items) {
  const list = document.createElement('ul');
  list.className = 'legend';
  for (const [type, text] of items) {
    const item = document.createElement('li');
    const svg = svgElement('svg', { viewBox: '0 0 56 14', 'aria-hidden': 'true' }, item);
    if (type === 'vertex') {
      const vertex = svgElement('g', { class: 'vertex--tree' }, svg);
      svgElement('circle', { class: 'vertex-dot', cx: 28, cy: 7, r: 6 }, vertex);
      item.append(text);
      list.append(item);
      continue;
    }
    const group = svgElement('g', { class: `edge--${type}` }, svg);
    svgElement('line', { class: 'line', x1: 2, y1: 7, x2: 54, y2: 7 }, group);
    svgElement('line', { class: 'line-core', x1: 2, y1: 7, x2: 54, y2: 7 }, group);
    item.append(text);
    list.append(item);
  }
  container.append(list);
}
