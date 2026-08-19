(function () {
  "use strict";

  var GRID_SIZE = 16;
  var TOTAL_CELLS = GRID_SIZE * GRID_SIZE;

  var pixels = new Array(TOTAL_CELLS).fill(null);
  var currentColor = "#000000";
  var currentTool = "pen"; // "pen" | "eraser"
  var isDrawing = false;
  var activeSwatchEl = null;

  var gridEl = document.getElementById("pixel-grid");
  var paletteEl = document.getElementById("palette");
  var customColorEl = document.getElementById("custom-color");
  var customColorLabelEl = document.querySelector(".custom-color-label");
  var toolPenBtn = document.getElementById("tool-pen");
  var toolEraserBtn = document.getElementById("tool-eraser");
  var clearBtn = document.getElementById("clear-btn");
  var scaleSelect = document.getElementById("scale-select");
  var saveBtn = document.getElementById("save-btn");
  var exportCanvas = document.getElementById("export-canvas");

  var cellEls = [];

  function initGrid() {
    var fragment = document.createDocumentFragment();
    for (var i = 0; i < TOTAL_CELLS; i++) {
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.index = String(i);
      fragment.appendChild(cell);
      cellEls.push(cell);
    }
    gridEl.appendChild(fragment);
  }

  function paintCell(index) {
    if (index === null || index === undefined || index < 0 || index >= TOTAL_CELLS) {
      return;
    }
    if (currentTool === "pen") {
      pixels[index] = currentColor;
      cellEls[index].style.backgroundColor = currentColor;
    } else {
      pixels[index] = null;
      cellEls[index].style.backgroundColor = "";
    }
  }

  function indexFromCellEl(el) {
    if (!el || !el.classList || !el.classList.contains("cell")) {
      return null;
    }
    var idx = parseInt(el.dataset.index, 10);
    return isNaN(idx) ? null : idx;
  }

  // --- 마우스 이벤트 (이벤트 위임) ---
  gridEl.addEventListener("mousedown", function (e) {
    var idx = indexFromCellEl(e.target);
    if (idx === null) return;
    isDrawing = true;
    paintCell(idx);
  });

  gridEl.addEventListener("mousemove", function (e) {
    if (!isDrawing) return;
    var idx = indexFromCellEl(e.target);
    if (idx === null) return;
    paintCell(idx);
  });

  document.addEventListener("mouseup", function () {
    isDrawing = false;
  });

  // --- 터치 이벤트 ---
  gridEl.addEventListener(
    "touchstart",
    function (e) {
      e.preventDefault();
      var touch = e.touches[0];
      if (!touch) return;
      var target = document.elementFromPoint(touch.clientX, touch.clientY);
      var idx = indexFromCellEl(target);
      if (idx === null) return;
      isDrawing = true;
      paintCell(idx);
    },
    { passive: false }
  );

  gridEl.addEventListener(
    "touchmove",
    function (e) {
      if (!isDrawing) return;
      e.preventDefault();
      var touch = e.touches[0];
      if (!touch) return;
      var target = document.elementFromPoint(touch.clientX, touch.clientY);
      var idx = indexFromCellEl(target);
      if (idx === null) return;
      paintCell(idx);
    },
    { passive: false }
  );

  gridEl.addEventListener("touchend", function () {
    isDrawing = false;
  });

  gridEl.addEventListener("touchcancel", function () {
    isDrawing = false;
  });

  // --- 팔레트 ---
  function setActiveSwatch(el) {
    if (activeSwatchEl) {
      activeSwatchEl.classList.remove("active");
    }
    activeSwatchEl = el;
    if (activeSwatchEl) {
      activeSwatchEl.classList.add("active");
    }
  }

  paletteEl.addEventListener("click", function (e) {
    var swatch = e.target.closest(".swatch");
    if (!swatch) return;
    currentColor = swatch.dataset.color;
    setActiveSwatch(swatch);
    setTool("pen");
  });

  customColorEl.addEventListener("input", function (e) {
    currentColor = e.target.value;
    setActiveSwatch(customColorLabelEl);
    setTool("pen");
  });

  // 초기 활성 스와치 표시
  setActiveSwatch(paletteEl.querySelector(".swatch.active"));

  // --- 도구 ---
  function setTool(tool) {
    currentTool = tool;
    toolPenBtn.classList.toggle("active", tool === "pen");
    toolEraserBtn.classList.toggle("active", tool === "eraser");
  }

  toolPenBtn.addEventListener("click", function () {
    setTool("pen");
  });

  toolEraserBtn.addEventListener("click", function () {
    setTool("eraser");
  });

  clearBtn.addEventListener("click", function () {
    if (!window.confirm("전체 그림을 지우시겠습니까?")) {
      return;
    }
    pixels.fill(null);
    for (var i = 0; i < TOTAL_CELLS; i++) {
      cellEls[i].style.backgroundColor = "";
    }
  });

  // --- PNG 저장 ---
  function exportPNG() {
    var scale = parseInt(scaleSelect.value, 10) || 10;
    var size = GRID_SIZE * scale;
    exportCanvas.width = size;
    exportCanvas.height = size;

    var ctx = exportCanvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);

    for (var y = 0; y < GRID_SIZE; y++) {
      for (var x = 0; x < GRID_SIZE; x++) {
        var color = pixels[y * GRID_SIZE + x];
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    exportCanvas.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "pixel-art.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  saveBtn.addEventListener("click", exportPNG);

  // --- 초기화 ---
  initGrid();
  setTool("pen");
})();
