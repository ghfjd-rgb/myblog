# 2048 게임 웹앱 — 구현 계획 (spec.md)

## 1. 파일 구조

```
/apps/2048/
├── index.html   # 게임 마크업 (그리드, 점수판, 버튼)
├── style.css    # 레이아웃, 타일 색상, 애니메이션, 반응형
├── script.js    # 게임 상태, 입력 처리, 렌더링
└── spec.md      # 본 계획 문서
```

- 외부 라이브러리/CDN 없음. 순수 바닐라 HTML/CSS/JS.
- 다른 폴더(myblog 루트, assets 등)는 건드리지 않음. 이 폴더 안에서 완전히 자체 완결.

## 2. 게임 로직 설계 (script.js)

### 2.1 상태 모델
- `board`: 4x4 2차원 배열(Array<Array<number>>), 0은 빈 칸, 그 외는 타일 값(2,4,8,...).
- `score`: 현재 점수 (숫자).
- `best`: 최고 점수 (localStorage에 저장, 페이지 재방문 시 유지).
- `gameOver`: boolean.
- `won`: boolean (2048 타일 최초 등장 시 true, "계속하기" 선택 가능).

### 2.2 초기화
- `initGame()`: board를 0으로 채우고, 랜덤 타일 2개 생성 후 렌더링.
- 새 게임/재시작 버튼 클릭 시 동일 함수 재호출.

### 2.3 이동/병합 알고리즘
공통 전략: 4방향 이동을 "왼쪽으로 밀기" 로직 하나로 통일하고, 방향에 따라 board를 회전(rotate)시킨 뒤 왼쪽 밀기를 적용하고 다시 역회전하는 방식 사용.

- `moveLeft(board)`:
  1. 각 행(row)에 대해 0을 제거한 나머지 값들을 왼쪽으로 압축(compact).
  2. 왼쪽부터 인접한 두 값이 같으면 병합: 값 합산, 점수에 합산값 추가, 병합된 칸은 한 번만 병합(같은 턴에 재병합 금지 — `merged` 플래그 배열로 관리).
  3. 병합 후 다시 압축하여 오른쪽 빈칸을 0으로 채움.
  4. 이동 발생 여부(moved: boolean)를 반환 — 실제로 값이 바뀐 경우에만 새 타일 생성.
- 방향별 처리:
  - 왼쪽(←): `moveLeft(board)` 그대로 적용.
  - 오른쪽(→): 각 행을 반전(reverse) → `moveLeft` → 다시 반전.
  - 위(↑): board를 전치(transpose) → `moveLeft`(행 단위 적용) → 다시 전치.
  - 아래(↓): 전치 → 각 행 반전 → `moveLeft` → 반전 → 전치.

### 2.4 랜덤 타일 생성
- `addRandomTile()`: board에서 값이 0인 칸들의 좌표 목록을 구함.
- 그 중 무작위 좌표 하나 선택.
- 90% 확률로 2, 10% 확률로 4를 배치 (원작 2048 규칙).
- 빈 칸이 없으면 아무 것도 하지 않음(이 경우는 게임오버 체크에서 처리됨).

### 2.5 입력 처리
- `keydown` 이벤트 리스너: ArrowUp/Down/Left/Right → 해당 방향 이동 함수 호출.
  - 방향키의 기본 스크롤 동작 방지(`event.preventDefault()`).
- 이동 처리 흐름(공통 `handleMove(direction)`):
  1. gameOver 상태면 무시.
  2. moved 플래그로 변경 여부 판단.
  3. 변경이 없으면(moved === false) 아무 것도 하지 않음(타일 생성 X, 렌더 스킵).
  4. 변경이 있으면 `addRandomTile()` 호출 → 화면 렌더 → 승리/패배 조건 체크.

### 2.6 승리 조건
- 이동 처리 후 board에 2048 이상의 값이 처음 등장하면 `won = true`.
- "승리했습니다! 계속하기" 오버레이 표시. "계속하기"를 누르면 게임을 이어가고, "새 게임"을 누르면 재시작.
- 승리 이후에도 계속 플레이 가능(원작처럼 승리는 1회성 알림, 게임은 계속 진행).

### 2.7 패배(게임 오버) 조건
- 매 이동 처리 후 다음을 확인하는 `isGameOver(board)`:
  1. 빈 칸(값이 0인 칸)이 하나라도 있으면 false(게임 계속).
  2. 빈 칸이 없다면, 인접한 칸(상하좌우) 중 같은 값이 있는 쌍이 하나라도 있으면 false(병합 가능하므로 계속).
  3. 위 두 조건 모두 해당 없으면 true(더 이상 이동/병합 불가 → 게임 오버).
- 게임 오버 시 `gameOver = true`, 오버레이에 "게임 오버! 최종 점수: N" 표시, "다시 시작" 버튼 노출.

### 2.8 렌더링
- `render()`: board 배열을 순회하며 `.tile` DOM 요소를 그리드 셀 위치에 배치.
- 타일 값에 따라 CSS 클래스(`tile-2`, `tile-4`, ..., `tile-2048`, `tile-super`)를 부여해 색상 구분.
- 새로 생성된 타일에는 `tile-new` 클래스(등장 애니메이션), 병합된 타일에는 `tile-merged` 클래스(pop 애니메이션).
- 점수판 갱신: `score`, `best` 텍스트 업데이트.
- 구현 단순화를 위해 매 이동마다 그리드 컨테이너 내부를 전체 재생성(innerHTML 재작성)하는 방식 채택 — 4x4 규모라 성능 문제 없음.

## 3. UI 레이아웃 설계 (index.html + style.css)

### 3.1 전체 구조
```html
<div class="app-2048">
  <header class="header">
    <h1>2048</h1>
    <div class="score-board">
      <div class="score-box">
        <span class="label">SCORE</span>
        <span class="value" id="score">0</span>
      </div>
      <div class="score-box">
        <span class="label">BEST</span>
        <span class="value" id="best">0</span>
      </div>
    </div>
  </header>

  <div class="controls-row">
    <p class="instructions">방향키 또는 스와이프로 이동하세요</p>
    <button id="restart-btn" class="restart-btn">새 게임</button>
  </div>

  <div class="board-wrap">
    <div class="grid-background" id="grid-background"></div>
    <div class="tile-container" id="tile-container"></div>
    <div class="overlay" id="overlay" hidden>
      <p id="overlay-message"></p>
      <button id="overlay-btn">다시 시작</button>
    </div>
  </div>
</div>
```

### 3.2 스타일 포인트
- 그리드: CSS Grid 4x4, `aspect-ratio: 1 / 1`로 정사각형 유지, 컨테이너 최대 너비 500px, `min(90vw, 500px)`로 반응형 처리.
- 타일 배경/텍스트 색상: 원작과 유사한 팔레트(2: 연한 베이지, 4: 살짝 진한 베이지, 8: 주황, ... 2048: 금색) — CSS 변수로 정의.
- 폰트: 시스템 폰트 스택 사용, 숫자가 커질수록 `font-size`를 줄이는 클래스 분기.
- 애니메이션: `@keyframes tile-pop`(scale 0→1), `@keyframes tile-merge`(scale 1→1.1→1) 등 순수 CSS.

### 3.3 재시작 버튼
- 상단 `restart-btn`: 언제든 클릭 시 확인 없이 즉시 재시작.
- 오버레이 내부 `overlay-btn`: 게임 오버/승리 시 노출, 클릭 시 재시작(또는 승리 시 "계속하기").

## 4. 모바일 대응 방식

### 4.1 스와이프 제스처
- `board-wrap` 요소에 `touchstart`, `touchmove`(스크롤 방지용 preventDefault), `touchend` 리스너 등록.
- `touchstart`에서 시작 좌표(x0, y0) 저장, `touchend`에서 종료 좌표와의 차이(dx, dy) 계산.
- 최소 스와이프 거리 임계값(예: 20~30px) 이상일 때만 방향 판정 (`abs(dx) > abs(dy)`면 좌/우, 아니면 상/하).
- 판정된 방향을 기존 `handleMove(direction)` 함수에 전달 — 키보드 입력과 동일한 처리 경로 재사용.
- `board-wrap`에 `touch-action: none;` CSS 적용 + `touchmove`에서 `preventDefault()`로 페이지 스크롤 방지.

### 4.2 반응형 레이아웃
- viewport meta 태그(`width=device-width, initial-scale=1.0`) 적용.
- 보드 너비를 `min(90vw, 500px)`로 지정.
- 점수판/버튼은 flexbox로 배치하고 좁은 화면에서 줄바꿈(`flex-wrap: wrap`) 허용.
- 터치 타깃(재시작 버튼 등)은 최소 44x44px 이상 확보.
- 안내 문구는 "방향키 또는 스와이프로 이동하세요"로 통합 작성.

## 5. 개발 순서 (Build 단계)
1. index.html 뼈대 + style.css 기본 레이아웃(그리드, 점수판) 작성.
2. script.js: board 상태, 렌더링, 랜덤 타일 생성까지 구현 후 육안 확인.
3. moveLeft 기반 4방향 이동/병합 로직 구현 및 키보드 입력 연결.
4. 게임오버/승리 판정 및 오버레이 UI 연결.
5. 터치 스와이프 이벤트 추가 및 모바일 반응형 스타일 다듬기.
6. 애니메이션(타일 등장/병합) 및 로컬 best score 저장 등 디테일 보강.
