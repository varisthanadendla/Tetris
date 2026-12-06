const canvas = document.getElement("board");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");
const COLS = 10, ROWS = 20, SIZE = 30;

const COLORS = [null,"#24d9ff","#ff4fd8","#ffe66d","#54f58a","#8e7cff","#ff8b45","#ff4878"];
const SHAPES = [
 null,
 [[1,1,1,1]],
 [[1,1],[1,1]],
 [[0,1,0],[1,1,1]],
 [[1,1,0],[0,1,1]],
 [[0,1,1],[1,1,0]],
 [[1,0,0],[1,1,1]],
 [[0,0,1],[1,1,1]]
];

let board, piece, nextPiece, score, lines, level, running, paused, dropCounter, dropInterval, lastTime;

function makeBoard() { return Array.from({length:ROWS}, () => Array(COLS).fill(0)); }
function randomPiece() { const type = 1 + Math.floor(Math.random()*7); return {type, matrix:SHAPES[type].map(r=>[...r]), x:0, y:0}; }
function spawn() {
  piece = nextPiece || randomPiece(); nextPiece = randomPiece();
  piece.x = Math.floor((COLS-piece.matrix[0].length)/2); piece.y = 0;
  if (collide(piece,0,0)) endGame();
  drawNext();
}

function collide(p, dx=0, dy=0, matrix=p.matrix) {
  for(let y=0;y<matrix.length;y++) for(let x=0;x<matrix[y].length;x++) {
    if(matrix[y][x]) { const bx=p.x+x+dx, by=p.y+y+dy; if(bx<0||bx>=COLS||by>=ROWS||(by>=0&&board[by][bx])) return true; }
  }
  return false;
}
function merge() { piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v&&piece.y+y>=0)board[piece.y+y][piece.x+x]=piece.type;})); }
function rotate() {
  if(!running||paused)return;
  const old=piece.matrix; const rotated=old[0].map((_,i)=>old.map(row=>row[i]).reverse());
  for(let kick=0;kick<3;kick++){const dx=kick===1?-1:kick===2?1:0; if(!collide({...piece,matrix:rotated},dx,0,rotated)){piece.matrix=rotated;piece.x+=dx;return;}}
}
function move(dx) { if(running&&!paused&&!collide(piece,dx,0)) piece.x+=dx; }
function softDrop() { if(running&&!paused) { if(!collide(piece,0,1)) piece.y++; else lockPiece(); } }
function hardDrop() { if(!running||paused)return; let bonus=0; while(!collide(piece,0,1)){piece.y++;bonus+=2;} score+=bonus; lockPiece(); }

function lockPiece() {
  merge(); clearLines(); applyObstacle(); spawn();
}
function clearLines() {
  let cleared=0;
  outer: for(let y=ROWS-1;y>=0;y--) { if(board[y].every(Boolean)){board.splice(y,1);board.unshift(Array(COLS).fill(0));cleared++;y++;} }
  if(cleared) { lines+=cleared; score += [0,100,300,500,800][cleared]*level; level=Math.floor(lines/5)+1; updateStats(); }
}

function specialLevel() {
  if(level>1 && level%3===0) return {name:"Obsidian Wall",type:"wall"};
  if(level>1 && level%2===0) return {name:"Pulse Grid",type:"pulse"};
  return null;
}
function applyObstacle() {
  const special=specialLevel();
  if(!special)return;
  if(special.type==="wall" && lines%5===0) {
    for(let x=0;x<COLS;x++) if(x!==((level*3)%COLS)&&Math.random()>.15) board[ROWS-1][x]=8;
  }
  if(special.type==="pulse" && lines%4===0) {
    for(let x=0;x<COLS;x+=2) board[Math.floor(Math.random()*3)+ROWS-3][x]=8;
  }
  document.getElementById("special-name").textContent=special.name;
}

function updateStats(){
  document.getElementById("score").textContent=String(score).padStart(6,"0");
  document.getElementById("lines").textContent=lines;
  document.getElementById("level").textContent=level;
  dropInterval=Math.max(90,850-(level-1)*75);
}
function drawCell(context,x,y,color,size=SIZE){
  context.fillStyle=color; context.fillRect(x*size+1,y*size+1,size-2,size-2);
  context.fillStyle="rgba(255,255,255,.25)"; context.fillRect(x*size+3,y*size+3,size-6,3);
  context.fillStyle="rgba(0,0,0,.18)"; context.fillRect(x*size+size-5,y*size+5,3,size-8);
}
function draw() {
  ctx.fillStyle="#090b18";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle="rgba(90,120,180,.12)";ctx.lineWidth=1;
  for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*SIZE,.5);ctx.lineTo(x*SIZE,canvas.height);ctx.stroke();}
  for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*SIZE+.5);ctx.lineTo(canvas.width,y*SIZE+.5);ctx.stroke();}
  board.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawCell(ctx,x,y,v===8?"#d9e1ff":COLORS[v]);}));
  if(piece)piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawCell(ctx,piece.x+x,piece.y+y,COLORS[piece.type]);}));
}
function drawNext(){nextCtx.clearRect(0,0,120,120);const m=nextPiece.matrix,s=24;const ox=(120-m[0].length*s)/2,oy=(120-m.length*s)/2;nextCtx.fillStyle="#090b18";nextCtx.fillRect(0,0,120,120);m.forEach((row,y)=>row.forEach((v,x)=>{if(v){nextCtx.fillStyle=COLORS[nextPiece.type];nextCtx.fillRect(ox+x*s+2,oy+y*s+2,s-4,s-4);}}));}

function update(time=0){if(!running)return;const delta=time-lastTime;lastTime=time;if(!paused){dropCounter+=delta;if(dropCounter>dropInterval)softDrop();dropCounter=0;}draw();requestAnimationFrame(update);}
function endGame(){running=false;const o=document.getElementById("overlay");document.getElementById("overlay-title").textContent="GAME OVER";document.getElementById("overlay-text").textContent=`Score ${score} • Level ${level}`;document.getElementById("start-btn").textContent="Play Again";o.classList.remove("hidden");}
function start(){board=makeBoard();score=0;lines=0;level=1;paused=false;running=true;dropCounter=0;lastTime=0;nextPiece=randomPiece();spawn();updateStats();document.getElementById("overlay").classList.add("hidden");update();}

document.getElementById("start-btn").addEventListener("click",start);
document.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"," "].includes(e.key))e.preventDefault();
  if(e.key==="p"||e.key==="P") { if(running){paused=!paused;const o=document.getElementById("overlay");if(paused){document.getElementById("overlay-title").textContent="PAUSED";document.getElementById("overlay-text").textContent="Press P to continue";document.getElementById("start-btn").textContent="Resume";o.classList.remove("hidden");}else o.classList.add("hidden");}}
  if(!running||paused)return;
  if(e.key==="ArrowLeft")move(-1); if(e.key=== "ArrowRight")move(1); if(e.key=== "ArrowDown")softDrop(); if(e.key=== "ArrowUp"||e.key==="x"||e.key=== "X")rotate(); if(e.key=== " ")hardDrop();
});
document.getElementById("start-btn").addEventListener("click",()=>{if(paused){paused=false;document.getElementById("overlay").classList.add("hidden");}});
document.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>{const a=b.dataset.action;if(a==="left")move(-1);if(a=== "right")move(1);if(a=== "rotate")rotate();if(a=== "down")softDrop();if(a==="drop")hardDrop();}));
draw();
