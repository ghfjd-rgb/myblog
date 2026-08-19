---
title: CSS 변수로 다크모드 쉽게 만들기
date: 2026-08-10
tags: [개발, CSS]
---

다크모드는 생각보다 간단하게 구현할 수 있다.

## 핵심 아이디어

`:root`에 색상을 CSS 변수로 정의하고, `[data-theme="dark"]` 선택자에서 값만 덮어쓰면 된다.

```css
:root {
  --bg: #ffffff;
  --text: #111;
}
[data-theme="dark"] {
  --bg: #16161a;
  --text: #eaeaef;
}
```

여기에 `localStorage`로 사용자 선택을 저장하면 새로고침해도 테마가 유지된다.
