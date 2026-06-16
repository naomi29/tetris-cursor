// --- 상수 ---
const COLS = 10;
const ROWS = 20;
const DROP_INTERVAL_MS = 800;

const LINE_SCORES = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

const PIECE_COLORS = {
  I: "piece-i",
  O: "piece-o",
  T: "piece-t",
  S: "piece-s",
  Z: "piece-z",
  J: "piece-j",
  L: "piece-l",
};

const PIECE_TYPES = Object.keys(SHAPES);

// --- DOM ---
const boardElement = document.getElementById("board");
const scoreElement = document.getElementById("score");
const statusElement = document.getElementById("status");
const startButton = document.getElementById("start-btn");
const restartButton = document.getElementById("restart-btn");

// --- 게임 상태 ---
const gameState = {
  board: createEmptyBoard(),
  score: 0,
  activePiece: createPiece("T"),
  dropTimer: null,
  isPlaying: false,
  isGameOver: false,
};

let isKeyboardRegistered = false;

// --- 보드 ---
function createEmptyBoard() {
  const board = [];
  for (let row = 0; row < ROWS; row++) {
    board[row] = [];
    for (let col = 0; col < COLS; col++) {
      board[row][col] = null;
    }
  }
  return board;
}

function isRowFull(row) {
  return row.every((cell) => cell !== null);
}

function clearLines(matrix) {
  let linesCleared = 0;

  for (let row = ROWS - 1; row >= 0; row--) {
    if (!isRowFull(matrix[row])) {
      continue;
    }

    matrix.splice(row, 1);
    matrix.unshift(new Array(COLS).fill(null));
    linesCleared += 1;
    row += 1;
  }

  return linesCleared;
}

function isOnBoard(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS;
}

// --- 블록 ---
function copyShape(shape) {
  return shape.map((row) => [...row]);
}

function createPiece(type) {
  const shape = SHAPES[type];
  const spawnCol = Math.floor((COLS - shape[0].length) / 2);

  return {
    type,
    shape: copyShape(shape),
    color: PIECE_COLORS[type],
    row: 0,
    col: spawnCol,
  };
}

function createRandomPiece() {
  const type = PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
  return createPiece(type);
}

function rotateShape(shape) {
  const rowCount = shape.length;
  const colCount = shape[0].length;
  const rotated = [];

  for (let col = 0; col < colCount; col++) {
    const newRow = [];
    for (let row = rowCount - 1; row >= 0; row--) {
      newRow.push(shape[row][col]);
    }
    rotated.push(newRow);
  }

  return rotated;
}

function forEachFilledCell(piece, offsetRow, offsetCol, callback) {
  const { shape, row, col } = piece;

  for (let shapeRow = 0; shapeRow < shape.length; shapeRow++) {
    for (let shapeCol = 0; shapeCol < shape[shapeRow].length; shapeCol++) {
      if (!shape[shapeRow][shapeCol]) {
        continue;
      }

      callback(row + shapeRow + offsetRow, col + shapeCol + offsetCol);
    }
  }
}

// --- 충돌·고정 ---
function canMove(piece, deltaCol, deltaRow, matrix) {
  let canPlace = true;

  forEachFilledCell(piece, deltaRow, deltaCol, (targetRow, targetCol) => {
    if (!canPlace) {
      return;
    }

    if (targetCol < 0 || targetCol >= COLS) {
      canPlace = false;
      return;
    }

    if (targetRow >= ROWS) {
      canPlace = false;
      return;
    }

    if (targetRow >= 0 && matrix[targetRow][targetCol] !== null) {
      canPlace = false;
    }
  });

  return canPlace;
}

function lockPiece(piece, matrix) {
  forEachFilledCell(piece, 0, 0, (boardRow, boardCol) => {
    if (isOnBoard(boardRow, boardCol)) {
      matrix[boardRow][boardCol] = piece.color;
    }
  });
}

// --- 점수·UI ---
function addLineScore(linesCleared) {
  if (linesCleared <= 0) {
    return;
  }

  gameState.score += LINE_SCORES[linesCleared] || linesCleared * 100;
  updateScoreDisplay(gameState.score);
}

function updateScoreDisplay(score) {
  scoreElement.textContent = score;
}

function updateStatusMessage(message) {
  statusElement.textContent = message;
}

function refreshBoard() {
  renderBoard(gameState.board, gameState.activePiece);
}

// --- 렌더링 ---
function createBoardCell(row, col, cellColor) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.dataset.row = row;
  cell.dataset.col = col;

  if (cellColor) {
    cell.classList.add("filled", cellColor);
  }

  return cell;
}

function renderBoard(board, activePiece) {
  boardElement.innerHTML = "";

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      boardElement.appendChild(createBoardCell(row, col, board[row][col]));
    }
  }

  if (activePiece) {
    drawPiece(activePiece);
  }
}

function drawPiece(piece) {
  forEachFilledCell(piece, 0, 0, (boardRow, boardCol) => {
    const cell = boardElement.querySelector(
      `[data-row="${boardRow}"][data-col="${boardCol}"]`
    );

    if (cell) {
      cell.classList.add("filled", piece.color);
    }
  });
}

// --- 플레이어 입력 ---
function tryMove(deltaCol, deltaRow) {
  const { activePiece, board } = gameState;

  if (!activePiece) {
    return false;
  }

  if (canMove(activePiece, deltaCol, deltaRow, board)) {
    activePiece.col += deltaCol;
    activePiece.row += deltaRow;
    return true;
  }

  return false;
}

function tryRotate() {
  const { activePiece, board } = gameState;

  if (!activePiece) {
    return false;
  }

  const previousShape = copyShape(activePiece.shape);
  activePiece.shape = rotateShape(activePiece.shape);

  if (!canMove(activePiece, 0, 0, board)) {
    activePiece.shape = previousShape;
    return false;
  }

  return true;
}

function settleActivePiece() {
  lockPiece(gameState.activePiece, gameState.board);
  const linesCleared = clearLines(gameState.board);
  addLineScore(linesCleared);
  spawnNextPiece();
}

function moveDown() {
  const { activePiece, board } = gameState;

  if (!activePiece) {
    return false;
  }

  if (canMove(activePiece, 0, 1, board)) {
    activePiece.row += 1;
    return true;
  }

  settleActivePiece();
  return true;
}

function hardDrop() {
  const { activePiece, board } = gameState;

  if (!activePiece) {
    return;
  }

  while (canMove(activePiece, 0, 1, board)) {
    activePiece.row += 1;
  }

  settleActivePiece();
}

function handleKeyDown(event) {
  const { isPlaying, activePiece, isGameOver } = gameState;

  if (!isPlaying || !activePiece || isGameOver) {
    return;
  }

  let shouldRender = false;

  switch (event.code) {
    case "ArrowLeft":
      event.preventDefault();
      shouldRender = tryMove(-1, 0);
      break;
    case "ArrowRight":
      event.preventDefault();
      shouldRender = tryMove(1, 0);
      break;
    case "ArrowDown":
      event.preventDefault();
      shouldRender = moveDown();
      break;
    case "ArrowUp":
      event.preventDefault();
      shouldRender = tryRotate();
      break;
    case "Space":
      event.preventDefault();
      hardDrop();
      shouldRender = true;
      break;
    default:
      return;
  }

  if (shouldRender) {
    refreshBoard();
  }
}

function registerKeyboardControls() {
  if (isKeyboardRegistered) {
    return;
  }

  document.addEventListener("keydown", handleKeyDown);
  isKeyboardRegistered = true;
}

// --- 게임 루프 ---
function spawnNextPiece() {
  gameState.activePiece = createRandomPiece();

  if (!canMove(gameState.activePiece, 0, 0, gameState.board)) {
    gameState.activePiece = null;
    gameState.isGameOver = true;
    stopGame();
    updateStatusMessage("게임 오버");
    renderBoard(gameState.board, null);
    return false;
  }

  return true;
}

function tick() {
  if (!gameState.activePiece) {
    return;
  }

  moveDown();
  refreshBoard();
}

function startGame() {
  if (gameState.isPlaying || gameState.isGameOver) {
    return;
  }

  stopGame();
  gameState.isPlaying = true;
  gameState.dropTimer = setInterval(tick, DROP_INTERVAL_MS);
  updateStatusMessage("진행 중");
}

function stopGame() {
  gameState.isPlaying = false;

  if (gameState.dropTimer !== null) {
    clearInterval(gameState.dropTimer);
    gameState.dropTimer = null;
  }
}

function resetGame() {
  stopGame();
  gameState.isGameOver = false;
  gameState.board = createEmptyBoard();
  gameState.score = 0;
  gameState.activePiece = createPiece("T");
  updateScoreDisplay(gameState.score);
  refreshBoard();
  updateStatusMessage("대기 중");
}

// --- 초기화 ---
startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", resetGame);
registerKeyboardControls();

refreshBoard();
updateScoreDisplay(gameState.score);
updateStatusMessage("대기 중");
