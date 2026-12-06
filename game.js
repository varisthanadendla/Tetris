const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");
const COLS = 10;
const ROWS = 20;
const SIZE = 30;

const COLORS = [null, "#24d9ff", "#ff4fd8", "#ffe66d", "#54f58a", "#8e7cff", "#ff8b45", "#ff4878"];
const SHAPES = [
  null,
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]]
];

let board;
let piece;
let nextPiece;
let score;
let lines;
let level;
let running = false;
let paused = false;
let dropCounter = 0;
let dropInterval = 850;
let lastTime = 0;

function makeBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const type = 1 + Math.floor(Math.random() * 7);
  return { type, matrix: SHAPES[type].map(row => [...row]), x: 0, y: 0 };
}

function spawn() {
  piece = nextPiece || randomPiece();
  nextPiece = randomPiece();
  piece.x = Math.floor((COLS - piece.matrix[0].length) / 2);
  piece.y = 0;
  drawNext();
  if (collide(piece)) endGame();
}

function collide(p, dx = 0, dy = 0, matrix = p.matrix) {
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      if (!matrix[y][x]) continue;
      const bx = p.x + x + dx;
      const by = p.y + y + dy;
      if (bx < 0 || bx >= COLS || by >= ROWS || (by >= 0 && board[by][bx])) return true;
    }
  }
  return false;
}

function merge() {
  piece.matrix.forEach((row, y) => row.forEach((value, x) => {
    if (value && piece.y + y >= 0) board[piece.y + y][piece.x + x] = piece.type;
  }));
}

function rotate() {
  if (!running || paused) return;
  const old = piece.matrix;
  const rotated = old[0].map((_, i) => old.map(row => row[i]).reverse());
  for (let kick = 0; kick < 3; kick++) {
    const dx = kick === 1 ? -1 : kick === 2 ? 1 : 0;
    if (!collide(piece, dx, 0, rotated)) {
      piece.matrix = rotated;
      piece.x += dx;
      return;
    }
  }
}

function move(dx) {
  if (running && !paused && !collide(piece, dx, 0)) piece.x += dx;
}

function softDrop() {
  if (!running || paused) return;
  if (!collide(piece, 0, 1)) {
    piece.y++;
  } else {
    lockPiece();
  }
}

function hardDrop() {
  if (!running || paused) return;
  let bonus = 0;
  while (!collide(piece, 0, 1)) {
    piece.y++;
    bonus += 2;
  }
  score += bonus;
  updateStats();
  lockPiece();
}

function lockPiece() {
  merge();
  clearLines();
  applyObstacle();
  spawn();
}

function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared++;
      y++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += ([0, 100, 300, 500, 800][cleared] || cleared * 200) * level;
    level = Math.floor(lines / 5) + 1;
    updateStats();
  }
}

function specialLevel() {
  if (level > 1 && level % 3 === 0) return { name: "Obsidian Wall", type: "wall" };
  if (level > 1 && level % 2 === 0) return { name: "Pulse Grid", type: "pulse" };
  return null;
}

function applyObstacle() {
  const special = specialLevel();
  const specialName = document.getElementById("special-name");
  if (!special) {
    specialName.textContent = "Regular level";
    return;
  }
  specialName.textContent = special.name;
  if (special.type === "wall" && lines > 0 && lines % 5 === 0) {
    for (let x = 0; x < COLS; x++) {
      if (x !== (level * 3) % COLS && Math.random() > 0.15) board[ROWS - 1][x] = 8;
    }
  }
  if (special.type === "pulse" && lines > 0 && lines % 4 === 0) {
    for (let x = 0; x < COLS; x += 2) board[Math.floor(Math.random() * 3) + ROWS - 3][x] = 8;
  }
}

function updateStats() {
  document.getElementById("score").textContent = String(score).padStart(6, "0");
  document.getElementById("lines").textContent = lines;
  document.getElementById("level").textContent = level;
  dropInterval = Math.max(90, 850 - (level - 1) * 75);
}

function drawCell(context, x, y, color, size = SIZE) {
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  context.fillStyle = "rgba(255,255,255,.25)";
  context.fillRect(x * size + 3, y * size + 3, size - 6, 3);
  context.fillStyle = "rgba(0,0,0,.18)";
  context.fillRect(x * size + size - 5, y * size + 5, 3, size - 8);
}

function draw() {
  ctx.fillStyle = "#090b18";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(90,120,180,.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath(); ctx.moveTo(x * SIZE, 0); ctx.lineTo(x * SIZE, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * SIZE); ctx.lineTo(canvas.width, y * SIZE); ctx.stroke();
  }
  if (board) board.forEach((row, y) => row.forEach((value, x) => {
    if (value) drawCell(ctx, x, y, value === 8 ? "#d9e1ff" : COLORS[value]);
  }));
  if (piece) piece.matrix.forEach((row, y) => row.forEach((value, x) => {
    if (value && piece.y + y >= 0) drawCell(ctx, piece.x + x, piece.y + y, COLORS[piece.type]);
  }));
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  nextCtx.fillStyle = "#090b18";
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!nextPiece) return;
  const matrix = nextPiece.matrix;
  const size = 24;
  const ox = (nextCanvas.width - matrix[0].length * size) / 2;
  const oy = (nextCanvas.height - matrix.length * size) / 2;
  matrix.forEach((row, y) => row.forEach((value, x) => {
    if (value) {
      nextCtx.fillStyle = COLORS[nextPiece.type];
      nextCtx.fillRect(ox + x * size + 2, oy + y * size + 2, size - 4, size - 4);
    }
  }));
}

function update(time = 0) {
  if (!running) return;
  const delta = time - lastTime;
  lastTime = time;
  if (!paused) {
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      softDrop();
      dropCounter = 0;
    }
  }
  draw();
  if (running) requestAnimationFrame(update);
}

function showOverlay(title, text, buttonText) {
  document.getElementById("overlay-title").textContent = title;
  document.getElementById("overlay-text").textContent = text;
  document.getElementById("start-btn").textContent = buttonText;
  document.getElementById("overlay").classList.remove("hidden");
}

function endGame() {
  running = false;
  showOverlay("GAME OVER", `Score ${score} • Level ${level}`, "Play Again");
}

function start() {
  board = makeBoard();
  piece = null;
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  running = true;
  dropCounter = 0;
  lastTime = 0;
  nextPiece = randomPiece();
  document.getElementById("special-name").textContent = "Ready";
  spawn();
  updateStats();
  document.getElementById("overlay").classList.add("hidden");
  draw();
  requestAnimationFrame(update);
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  if (paused) showOverlay("PAUSED", "Press P or select Resume to continue", "Resume");
  else document.getElementById("overlay").classList.add("hidden");
}

document.getElementById("start-btn").addEventListener("click", () => {
  if (paused) togglePause();
  else start();
});

document.addEventListener("keydown", event => {
  if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(event.key)) event.preventDefault();
  if (event.key === "p" || event.key === "P") {
    togglePause();
    return;
  }
  if (!running || paused) return;
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowDown") softDrop();
  if (event.key === "ArrowUp" || event.key === "x" || event.key === "X") rotate();
  if (event.key === " ") hardDrop();
});

document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
  const action = button.dataset.action;
  if (action === "left") move(-1);
  if (action === "right") move(1);
  if (action === "rotate") rotate();
  if (action === "down") softDrop();
  if (action === "drop") hardDrop();
}));

draw();
