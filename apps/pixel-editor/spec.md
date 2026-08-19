# 픽셀아트 에디터 웹앱 — 구현 계획 (spec.md)

## 1. 파일 구조

```
/apps/pixel-editor/
├── index.html   # 마크업: 그리드, 팔레트, 도구 버튼, 저장 버튼
├── style.css    # 레이아웃, 그리드 셀 스타일, 팔레트 UI, 반응형
├── script.js    # 상태 관리, 렌더링, 입력 처리, PNG 저장 로직
└── spec.md      # 본 계획 문서
```

- 외부 라이브러리/CDN 없음. `/apps/2048/`과 동일하게 완전 자체 완결.
- 다른 폴더(myblog 루트, assets 등) 건드리지 않음.

## 2. 그리드 렌더링 방식 — DOM 그리드 + 저장 시점에만 canvas

**DOM 기반(16x16 div 그리드)으로 그리다가, 저장 버튼을 누를 때만 오프스크린 `<canvas>`에 옮겨 그려 PNG로 export하는 방식**을 채택.

이유:
- DOM 그리드는 CSS Grid로 반응형 처리가 쉽고, 클릭/터치 이벤트를 셀 단위 `data-x`/`data-y` 속성으로 다루기 편함(좌표 계산 불필요).
- canvas에 직접 그리면 마우스/터치 좌표 → 셀 인덱스 변환 로직이 필요하고, 호버 강조 등 시각 효과도 CSS로 처리할 수 없어 구현이 번거로움.
- 2048 예제도 DOM 기반 렌더링을 채택해 컨벤션과 일치.
- 저장은 1회성 변환 작업이므로, 256개 셀의 색상 값을 순회하며 canvas에 `fillRect`로 그리는 것으로 충분히 가볍고 간단함.

## 3. 데이터 모델 (script.js)

- `GRID_SIZE = 16`
- `pixels`: 길이 256의 1차원 배열, 각 원소는 색상 문자열(`"#rrggbb"`) 또는 `null`(빈 칸).
- `currentColor`: 현재 선택된 색상 (기본값 `#000000`).
- `currentTool`: `"pen"` | `"eraser"`.
- `isDrawing`: boolean, mousedown/touchstart~mouseup/touchend 사이 드래그 상태 추적.

## 4. UI 레이아웃 (index.html)

```html
<div class="app-pixel-editor">
  <header class="header">
    <h1>픽셀아트 에디터</h1>
    <p class="instructions">클릭 또는 드래그해서 16x16 그림을 그려보세요</p>
  </header>

  <div class="toolbar">
    <div class="palette" id="palette">
      <button class="swatch active" data-color="#000000" style="background:#000000"></button>
      <!-- 기본 팔레트 8~12색 -->
      <label class="custom-color-label">
        <input type="color" id="custom-color" value="#000000">
      </label>
    </div>

    <div class="tools">
      <button id="tool-pen" class="tool-btn active" data-tool="pen">펜</button>
      <button id="tool-eraser" class="tool-btn" data-tool="eraser">지우개</button>
      <button id="clear-btn" class="tool-btn danger">전체 지우기</button>
    </div>
  </div>

  <div class="grid-wrap">
    <div class="pixel-grid" id="pixel-grid"></div>
  </div>

  <div class="export-row">
    <label for="scale-select">저장 크기</label>
    <select id="scale-select">
      <option value="1">16x16 (원본)</option>
      <option value="10" selected>160x160 (10배)</option>
      <option value="20">320x320 (20배)</option>
    </select>
    <button id="save-btn" class="save-btn">PNG로 저장</button>
  </div>

  <canvas id="export-canvas" hidden></canvas>
</div>
```

- `pixel-grid`는 script.js에서 `initGrid()` 시 256개의 `<div class="cell" data-index="N">`을 생성해 append (CSS Grid `grid-template-columns: repeat(16, 1fr)`).
- `export-canvas`는 화면에 보이지 않는(`hidden`) 실제 PNG 생성용 canvas.

## 5. 색상 팔레트 UI 설계

- 기본 팔레트: 8~12개 대표 색상(검정, 흰색, 회색, 빨강, 주황, 노랑, 초록, 파랑, 남색, 보라, 갈색, 살구색) 버튼 스와치.
- 클릭 시 해당 스와치에 `.active` 클래스 부여(테두리 강조), `currentColor` 갱신, 자동으로 `currentTool = "pen"`으로 전환.
- 커스텀 색상: `<input type="color">`를 팔레트 끝에 배치. `input` 이벤트에서 `currentColor` 갱신 및 활성 표시(`activeSwatchEl` 변수로 기본 스와치/커스텀 인풋 중 활성 상태 추적).
- 팔레트 영역은 `flex-wrap: wrap`으로 좁은 화면에서 자동 줄바꿈.

## 6. 그리기 상호작용 설계

- **이벤트 위임**: `pixel-grid` 컨테이너 하나에만 리스너를 걸고 `event.target`이 `.cell`인지 확인 후 처리(256개 개별 리스너 대신 위임으로 간결하게).
- **드래그로 연속 칠하기**:
  - `mousedown` on `.cell` → `isDrawing = true` + 즉시 칠하기.
  - `mousemove`(grid에 위임) → `isDrawing`이 true이고 대상이 `.cell`이면 칠하기.
  - `mouseup`(document 전체) → `isDrawing = false` (그리드 밖에서 뗀 경우까지 커버).
- **펜 모드**: `pixels[index] = currentColor` 설정, 해당 DOM 셀 `background-color` 즉시 갱신.
- **지우개 모드**: `pixels[index] = null` 설정, 셀 배경을 빈 칸 상태(체크무늬)로 되돌림.
- **전체 지우기**: `clear-btn` 클릭 시 `confirm()` 확인 후 `pixels` 전체 초기화 및 재렌더링.
- 공통 헬퍼 `paintCell(index)`: 클릭/드래그/터치 경로가 모두 이 함수를 재사용.
- 빈 칸은 체크무늬 배경(CSS `background-image` 반복 그라디언트)으로 표시해 투명 영역 구분.

## 7. PNG 저장 로직 설계

- `scale-select`로 배율 선택(1배=16x16 원본, 10배=160x160, 20배=320x320). 기본값 10배.
- `save-btn` 클릭 시 `exportPNG()`:
  1. `export-canvas`의 `width`/`height`를 `16 * scale`로 설정.
  2. `ctx.imageSmoothingEnabled = false` (확대해도 픽셀이 또렷하게 유지).
  3. `pixels` 순회하며 `ctx.fillRect(x*scale, y*scale, scale, scale)`로 그림. `null`이면 투명 유지(그리지 않음, canvas 기본 배경은 투명).
  4. `canvas.toBlob(blob => {...}, 'image/png')` 사용 → `URL.createObjectURL(blob)`로 임시 URL 생성.
  5. 임시 `<a>` 엘리먼트(`download='pixel-art.png'`)로 다운로드 트리거 후 `URL.revokeObjectURL(url)`로 메모리 해제.
- 파일명은 고정 `pixel-art.png`.

## 8. 모바일 터치 대응

- `pixel-grid`에 `touch-action: none;` CSS 적용해 스크롤/핀치줌과 그리기 제스처 충돌 방지.
- `touchstart`/`touchmove` → `event.touches[0]`의 좌표로 `document.elementFromPoint(x, y)`를 사용해 대상 셀 판별 → `.cell`이면 `paintCell` 호출 (터치는 이동 중 `target`이 시작 요소로 고정되므로 좌표 기반 판별 필수).
- `touchend`/`touchcancel` → `isDrawing = false`.
- 팔레트 스와치, 도구 버튼, 저장 버튼 등 터치 타깃은 최소 40~44px 이상.
- 뷰포트 메타 태그(`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`)로 확대/축소 방지.
- 그리드 컨테이너 너비는 `min(90vw, 480px)`, `aspect-ratio: 1 / 1` 유지.
- 마우스 이벤트와 터치 이벤트는 별도 리스너로 병행 등록하되, 공통 `paintCell(index)` 헬퍼만 공유.

## 9. 개발 순서 (Build 단계)

1. index.html 뼈대 + style.css 기본 레이아웃(그리드 16x16, 팔레트, 도구 버튼) 작성.
2. script.js: `pixels` 상태 배열, `initGrid()`로 DOM 셀 생성, 클릭 시 색칠까지 구현 후 육안 확인.
3. 드래그(mousedown/mousemove/mouseup) 연속 칠하기 구현.
4. 지우개 모드, 전체 지우기 버튼 연결.
5. 커스텀 색상 picker 연동, 활성 스와치 표시 로직 정리.
6. PNG 저장(`export-canvas`, `toBlob`, 다운로드 트리거) 구현 및 배율 옵션 연결.
7. 터치 이벤트(touchstart/touchmove/touchend) 추가, 모바일 반응형 스타일 다듬기.
