const boardEl = document.getElementById("board");
const decisionsEl = document.getElementById("decisions");
const backtracksEl = document.getElementById("backtracks");
const statusEl = document.getElementById("status");
const traceEl = document.getElementById("trace");

const puzzles = {
  easy: [
    [5,3,0,0,7,0,0,0,0],
    [6,0,0,1,9,5,0,0,0],
    [0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],
    [4,0,0,8,0,3,0,0,1],
    [7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],
    [0,0,0,4,1,9,0,0,5],
    [0,0,0,0,8,0,0,7,9]
  ],
  hard: [
    [0,0,0,0,0,0,2,0,0],
    [0,8,0,0,0,7,0,9,0],
    [6,0,2,0,0,0,5,0,0],
    [0,7,0,0,6,0,0,0,0],
    [0,0,0,9,0,1,0,0,0],
    [0,0,0,0,2,0,0,4,0],
    [0,0,5,0,0,0,6,0,3],
    [0,9,0,4,0,0,0,7,0],
    [0,0,6,0,0,0,0,0,0]
  ]
};

let grid = [];
let given = [];
let solver = null;
let decisions = 0;
let backtracks = 0;

function clone(board) {
  return board.map((row) => [...row]);
}

function load(name) {
  grid = clone(puzzles[name]);
  given = clone(puzzles[name]);
  decisions = 0;
  backtracks = 0;
  solver = solverGen(grid);
  traceEl.innerHTML = "";
  statusEl.textContent = "Ready";
  render();
}

function render(focus = null) {
  boardEl.innerHTML = "";
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const input = document.createElement("input");
      input.className = "cell";
      input.maxLength = 1;
      input.value = grid[r][c] || "";
      if (given[r][c] !== 0) {
        input.classList.add("given");
        input.readOnly = true;
      }
      if (focus && focus.r === r && focus.c === c) input.classList.add("focus");
      input.addEventListener("input", () => {
        const v = Number(input.value);
        grid[r][c] = Number.isInteger(v) && v >= 1 && v <= 9 ? v : 0;
      });
      boardEl.appendChild(input);
    }
  }

  decisionsEl.textContent = String(decisions);
  backtracksEl.textContent = String(backtracks);
}

function valid(board, r, c, n) {
  for (let i = 0; i < 9; i += 1) {
    if (board[r][i] === n) return false;
    if (board[i][c] === n) return false;
  }
  const sr = Math.floor(r / 3) * 3;
  const sc = Math.floor(c / 3) * 3;
  for (let i = sr; i < sr + 3; i += 1) {
    for (let j = sc; j < sc + 3; j += 1) {
      if (board[i][j] === n) return false;
    }
  }
  return true;
}

function nextCell(board) {
  let best = null;
  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      if (board[r][c] !== 0) continue;
      const candidates = [];
      for (let n = 1; n <= 9; n += 1) if (valid(board, r, c, n)) candidates.push(n);
      if (!best || candidates.length < best.candidates.length) {
        best = { r, c, candidates };
      }
    }
  }
  return best;
}

function* solverGen(board) {
  const target = nextCell(board);
  if (!target) {
    yield { type: "done" };
    return true;
  }

  const { r, c, candidates } = target;
  if (candidates.length === 0) {
    backtracks += 1;
    yield { type: "dead", r, c };
    return false;
  }

  for (const n of candidates) {
    board[r][c] = n;
    decisions += 1;
    yield { type: "try", r, c, n };

    const ok = yield* solverGen(board);
    if (ok) return true;

    board[r][c] = 0;
    backtracks += 1;
    yield { type: "backtrack", r, c };
  }

  return false;
}

function pushTrace(msg) {
  const li = document.createElement("li");
  li.textContent = msg;
  traceEl.prepend(li);
  if (traceEl.children.length > 40) traceEl.removeChild(traceEl.lastChild);
}

function stepSolve() {
  if (!solver) solver = solverGen(grid);
  const { value, done } = solver.next();

  if (done || value?.type === "done") {
    statusEl.textContent = "Solved";
    render();
    pushTrace("Solved puzzle.");
    return;
  }

  if (value.type === "try") pushTrace(`Try r${value.r + 1}c${value.c + 1} = ${value.n}`);
  if (value.type === "dead") pushTrace(`Dead-end at r${value.r + 1}c${value.c + 1}`);
  if (value.type === "backtrack") pushTrace(`Backtrack from r${value.r + 1}c${value.c + 1}`);

  statusEl.textContent = "Solving";
  render(value);
}

function solveAll() {
  let guard = 0;
  while (statusEl.textContent !== "Solved" && guard < 20000) {
    stepSolve();
    guard += 1;
  }
}

document.getElementById("loadEasy").addEventListener("click", () => load("easy"));
document.getElementById("loadHard").addEventListener("click", () => load("hard"));
document.getElementById("step").addEventListener("click", stepSolve);
document.getElementById("solve").addEventListener("click", solveAll);
document.getElementById("reset").addEventListener("click", () => load("easy"));

load("easy");
