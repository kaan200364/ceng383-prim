# Grow the Cheapest Network

An interactive web app that teaches minimum spanning trees and Prim's algorithm to complete beginners, in six stages. CENG383 Project II, Çankaya University.

## Start the app

You need Windows 11 and Google Chrome. There is nothing to install, and the app works without the internet.

1. If you downloaded a zip file, extract it first. Do not start the app from inside the zip.
2. Double-click `start.bat`. You can also open `index.html` in Chrome yourself.

Each stage opens when the check of the stage before it is passed. Progress is saved in the browser; **Reset progress** at the bottom of the page starts again from stage 1.

The whole app works with the keyboard: `Tab` to move, `Enter` or `Space` to choose. In stages 5 and 6, `←` and `→` go one step back or forward. When you choose the vertices yourself in stage 5, you can also type the number of a vertex.

## Run the tests

The tests need [Node.js](https://nodejs.org) (developed with version 22). No packages are needed.

Double-click `run_tests.bat`, or run this in the project folder:

```
node tests/run-tests.js
```

This runs all graph files (T1–T10 from the handout, T11 and T12 are my own), compares Prim with Kruskal on 300 random graphs, and saves the report in `tests/results.txt`.

To run Prim on one graph file (test mode):

```
node prim.js tests/T1.txt
```

```
weight 24 edges 6 connected yes
```

A graph file has `n m` in the first line and then `m` lines `u v w`. Vertices are numbered from 0, and the run starts at vertex 0.

To print every pop and the queue after it, in the format of the lecture notes:

```
node tests/trace.js tests/T1.txt 0
```

Add `--full` to see the arrays, the candidate edges and the code lines of every step.

## Files

| File | What it does |
|---|---|
| `start.bat` | Opens the app |
| `run_tests.bat` | Runs all tests |
| `index.html` | The page; loads the style and the scripts |
| `style.css` | Colours, line styles and layout |
| `prim.js` | The Prim core: graph reader, min-heap, `prim()`, step recorder and test mode. Contains no user-interface code; the app and the tests use this same file |
| `js/draw.js` | Draws graphs as SVG |
| `js/stages.js` | Stages 1–4, all check questions of these stages, stage lock and progress |
| `js/player.js` | Stage 5: step by step, and choosing the vertices yourself |
| `js/program.js` | Stage 6: priority queue, code and running time |
| `tests/T1.txt` … `T12.txt` | Test graphs |
| `tests/expected.txt` | Expected output for every test graph |
| `tests/run-tests.js` | Runs the tests and writes `tests/results.txt` |
| `tests/results.txt` | Report of the last test run |
| `tests/generate.js` | Creates the large graphs T9 and T10 with the rule of the handout |
| `tests/trace.js` | Prints a run step by step |
| `prompt-log.md` | Log of the prompts given to the AI tool |

## Team

Kaan Turkay (202228049). I worked alone.

## AI tools used

| Tool | Model | Used for |
|---|---|---|
| Claude (Anthropic), in the Claude app | Claude Opus 5.6 | Planning, code, lesson text and questions, tests, and this README |

The prompts, and what I checked, changed or rejected, are in `prompt-log.md`.

## Sources

- CENG383 lecture notes, *Minimum Spanning Trees II: Prim's Algorithm*: definitions, pseudocode, the lazy-deletion version, the campus graph and the running time.
- CENG383 slides with the same title: graph H and the graph with equal weights.
- CENG383 project handout: test graphs T1–T10 with their expected results.
- Cayley's formula, n^(n−2) spanning trees when every pair of vertices is joined: used for one table in stage 3. It is not in the lecture notes.
- The Okabe–Ito colour palette for colour-blind readers: the basis for the colours, which were darkened for contrast.

The app uses no external libraries, fonts or images.
