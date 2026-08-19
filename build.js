const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

const ROOT = __dirname;
const POSTS_DIR = path.join(ROOT, 'posts');
const OUT_POST_DIR = path.join(ROOT, 'p');
const DATA_DIR = path.join(ROOT, 'data');
const LAYOUT = fs.readFileSync(path.join(ROOT, 'templates', 'layout.html'), 'utf-8');

const APPS = [
  {
    title: '2048',
    description: '방향키(또는 스와이프)로 숫자 타일을 밀어서 합치는 퍼즐 게임. 점수판 포함.',
    url: 'apps/2048/index.html',
  },
  {
    title: '픽셀아트 에디터',
    description: '16x16 격자에 도트를 찍어 그림을 그리고 PNG로 저장할 수 있는 에디터. 색상 팔레트 포함.',
    url: 'apps/pixel-editor/index.html',
  },
];

function slugify(filename) {
  return filename.replace(/\.md$/, '');
}

function excerptOf(html, len) {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > len ? text.slice(0, len) + '…' : text;
}

function render(title, description, assetPrefix, content) {
  return LAYOUT
    .replaceAll('{{TITLE}}', title)
    .replaceAll('{{DESCRIPTION}}', description)
    .replaceAll('{{ASSET_PREFIX}}', assetPrefix)
    .replace('{{CONTENT}}', content);
}

function main() {
  if (!fs.existsSync(POSTS_DIR)) fs.mkdirSync(POSTS_DIR, { recursive: true });
  fs.mkdirSync(OUT_POST_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md'));

  const posts = files.map((file) => {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8');
    const { data, content } = matter(raw);
    const slug = slugify(file);
    const html = marked.parse(content);
    const tags = Array.isArray(data.tags) ? data.tags : (data.tags ? [data.tags] : []);
    return {
      slug,
      title: data.title || slug,
      date: data.date ? String(data.date) : '',
      tags,
      html,
      excerpt: excerptOf(html, 120),
    };
  });

  posts.sort((a, b) => (a.date < b.date ? 1 : -1));

  // 개별 글 상세 페이지 생성
  for (const post of posts) {
    const tagsHtml = post.tags
      .map((t) => `<span class="tag">${t}</span>`)
      .join(' ');
    const content = `
<article class="post-detail">
  <h1>${post.title}</h1>
  <div class="post-meta">
    <time>${post.date}</time>
    <div class="tags">${tagsHtml}</div>
  </div>
  <div class="post-body">${post.html}</div>
  <p class="back-link"><a href="../index.html">← 목록으로</a></p>
</article>`;
    const page = render(post.title, post.excerpt, '../', content);
    fs.writeFileSync(path.join(OUT_POST_DIR, `${post.slug}.html`), page, 'utf-8');
  }

  // 검색/필터용 인덱스 데이터
  const index = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    date: p.date,
    tags: p.tags,
    excerpt: p.excerpt,
    url: `p/${p.slug}.html`,
  }));
  fs.writeFileSync(path.join(DATA_DIR, 'posts.json'), JSON.stringify(index, null, 2), 'utf-8');

  // 목록 페이지 (index.html) - 초기 렌더링 포함
  const allTags = [...new Set(posts.flatMap((p) => p.tags))].sort();
  const tagButtons = allTags
    .map((t) => `<button class="tag-filter" data-tag="${t}">${t}</button>`)
    .join('');

  const listItems = posts
    .map(
      (p) => `
    <li class="post-card" data-tags="${p.tags.join(',')}" data-title="${p.title.toLowerCase()}" data-excerpt="${p.excerpt.toLowerCase()}">
      <a class="post-card-link" href="p/${p.slug}.html">
        <h2>${p.title}</h2>
        <div class="post-meta">
          <time>${p.date}</time>
          <div class="tags">${p.tags.map((t) => `<span class="tag">${t}</span>`).join(' ')}</div>
        </div>
        <p class="excerpt">${p.excerpt}</p>
      </a>
    </li>`
    )
    .join('');

  const appsHtml = APPS.map(
    (a) => `
    <li class="app-card">
      <a class="app-card-link" href="${a.url}">
        <h2>${a.title}</h2>
        <p class="excerpt">${a.description}</p>
      </a>
    </li>`
  ).join('');

  const appsSection = APPS.length
    ? `
<section class="apps-section">
  <h2 class="section-title">미니 웹앱</h2>
  <ul class="app-list">${appsHtml}</ul>
</section>`
    : '';

  const indexContent = `
<section class="list-controls">
  <input type="search" id="search-input" placeholder="검색어를 입력하세요..." aria-label="글 검색">
  <div class="tag-filters" id="tag-filters">
    <button class="tag-filter active" data-tag="">전체</button>
    ${tagButtons}
  </div>
</section>
<ul class="post-list" id="post-list">${listItems}</ul>
<p class="empty-state" id="empty-state" hidden>검색 결과가 없습니다.</p>
${appsSection}`;

  const indexPage = render('내 블로그', '마크다운으로 쓰는 블로그', '', indexContent);
  fs.writeFileSync(path.join(ROOT, 'index.html'), indexPage, 'utf-8');

  console.log(`빌드 완료: 글 ${posts.length}개`);
}

main();
