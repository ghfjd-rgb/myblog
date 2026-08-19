(function () {
  "use strict";

  const SIZE = 4;
  const WIN_VALUE = 2048;
  const STORAGE_KEY = "game-2048-best";

  let board = [];
  let score = 0;
  let best = 0;
  let gameOver = false;
  let won = false;
  let keepPlayingAfterWin = false;

  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const gridBackgroundEl = document.getElementById("grid-background");
  const tileContainerEl = document.getElementById("tile-container");
  const overlayEl = document.getElementById("overlay");
  const overlayMessageEl = document.getElementById("overlay-message");
  const overlayBtnEl = document.getElementById("overlay-btn");
  const restartBtnEl = document.getElementById("restart-btn");
  const boardWrapEl = document.getElementById("board-wrap");

  function createEmptyBoard() {
    const b = [];
    for (let r = 0; r < SIZE; r++) {
      b.push(new Array(SIZE).fill(0));
    }
    return b;
  }

  function getEmptyCells(b) {
    const cells = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (b[r][c] === 0) cells.push([r, c]);
      }
    }
    return cells;
  }

  function addRandomTile() {
    const empty = getEmptyCells(board);
    if (empty.length === 0) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.9 ? 2 : 4;
    return [r, c];
  }

  // --- moveLeft-based movement/merge logic ---

  function compactRow(row) {
    return row.filter((v) => v !== 0);
  }

  function moveRowLeft(row) {
    let moved = false;
    let gained = 0;
    let compacted = compactRow(row);

    for (let i = 0; i < compacted.length - 1; i++) {
      if (compacted[i] !== 0 && compacted[i] === compacted[i + 1]) {
        compacted[i] = compacted[i] * 2;
        gained += compacted[i];
        compacted[i + 1] = 0;
      }
    }

    compacted = compactRow(compacted);
    while (compacted.length < SIZE) compacted.push(0);

    for (let i = 0; i < SIZE; i++) {
      if (compacted[i] !== row[i]) moved = true;
    }

    return { row: compacted, moved, gained };
  }

  function moveLeft(b) {
    let moved = false;
    let gained = 0;
    const newBoard = [];
    for (let r = 0; r < SIZE; r++) {
      const result = moveRowLeft(b[r]);
      newBoard.push(result.row);
      if (result.moved) moved = true;
      gained += result.gained;
    }
    return { board: newBoard, moved, gained };
  }

  function reverseRows(b) {
    return b.map((row) => [...row].reverse());
  }

  function transpose(b) {
    const t = createEmptyBoard();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        t[c][r] = b[r][c];
      }
    }
    return t;
  }

  function move(direction) {
    let working = board;
    let transposed = false;
    let reversed = false;

    if (direction === "right") {
      working = reverseRows(working);
      reversed = true;
    } else if (direction === "up") {
      working = transpose(working);
      transposed = true;
    } else if (direction === "down") {
      working = transpose(working);
      working = reverseRows(working);
      transposed = true;
      reversed = true;
    }

    const result = moveLeft(working);
    let finalBoard = result.board;

    if (reversed) finalBoard = reverseRows(finalBoard);
    if (transposed) finalBoard = transpose(finalBoard);

    return { board: finalBoard, moved: result.moved, gained: result.gained };
  }

  function boardHasValue(b, value) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (b[r][c] === value) return true;
      }
    }
    return false;
  }

  function isGameOver(b) {
    if (getEmptyCells(b).length > 0) return false;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = b[r][c];
        if (c + 1 < SIZE && b[r][c + 1] === v) return false;
        if (r + 1 < SIZE && b[r + 1][c] === v) return false;
      }
    }
    return true;
  }

  // --- Game flow ---

  function handleMove(direction) {
    if (gameOver) return;
    if (won && !keepPlayingAfterWin) return;

    const result = move(direction);
    if (!result.moved) return;

    board = result.board;
    score += result.gained;
    if (score > best) {
      best = score;
      saveBest();
    }

    addRandomTile();
    render();

    if (!won && boardHasValue(board, WIN_VALUE)) {
      won = true;
      showOverlay("승리했습니다! 🎉", "계속하기");
      return;
    }

    if (isGameOver(board)) {
      gameOver = true;
      showOverlay("게임 오버! 최종 점수: " + score, "다시 시작");
    }
  }

  function showOverlay(message, btnText) {
    overlayMessageEl.textContent = message;
    overlayBtnEl.textContent = btnText;
    overlayEl.hidden = false;
  }

  function hideOverlay() {
    overlayEl.hidden = true;
  }

  function loadBest() {
    const stored = localStorage.getItem(STORAGE_KEY);
    best = stored ? parseInt(stored, 10) || 0 : 0;
  }

  function saveBest() {
    localStorage.setItem(STORAGE_KEY, String(best));
  }

  function initGame() {
    board = createEmptyBoard();
    score = 0;
    gameOver = false;
    won = false;
    keepPlayingAfterWin = false;
    hideOverlay();
    addRandomTile();
    addRandomTile();
    render();
  }

  function tileClassForValue(value) {
    if (value <= 2048) return "tile-" + value;
    return "tile-super";
  }

  function renderGridBackground() {
    if (gridBackgroundEl.childElementCount === SIZE * SIZE) return;
    gridBackgroundEl.innerHTML = "";
    for (let i = 0; i < SIZE * SIZE; i++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      gridBackgroundEl.appendChild(cell);
    }
  }

  function render() {
    renderGridBackground();

    tileContainerEl.innerHTML = "";
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const value = board[r][c];
        if (value === 0) continue;
        const tile = document.createElement("div");
        tile.className = "tile " + tileClassForValue(value);
        tile.style.gridRowStart = r + 1;
        tile.style.gridColumnStart = c + 1;
        tile.textContent = value;
        tileContainerEl.appendChild(tile);
      }
    }

    scoreEl.textContent = String(score);
    bestEl.textContent = String(best);
  }

  // --- Input handling ---

  const KEY_DIRECTIONS = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
  };

  document.addEventListener("keydown", (e) => {
    const direction = KEY_DIRECTIONS[e.key];
    if (!direction) return;
    e.preventDefault();
    handleMove(direction);
  });

  restartBtnEl.addEventListener("click", () => {
    initGame();
  });

  overlayBtnEl.addEventListener("click", () => {
    if (won && !gameOver) {
      keepPlayingAfterWin = true;
      hideOverlay();
    } else {
      initGame();
    }
  });

  // --- Touch / swipe handling ---

  let touchStartX = 0;
  let touchStartY = 0;
  const SWIPE_THRESHOLD = 24;

  boardWrapEl.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  boardWrapEl.addEventListener(
    "touchmove",
    (e) => {
      e.preventDefault();
    },
    { passive: false }
  );

  boardWrapEl.addEventListener("touchend", (e) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      handleMove(dx > 0 ? "right" : "left");
    } else {
      handleMove(dy > 0 ? "down" : "up");
    }
  });

  // --- Init ---
  loadBest();
  initGame();
})();
