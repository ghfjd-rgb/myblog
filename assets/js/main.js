(function () {
  // 다크모드 토글
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme');
      var next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
    });
  }

  // 목록 페이지 검색 + 태그 필터
  var list = document.getElementById('post-list');
  if (!list) return;

  var searchInput = document.getElementById('search-input');
  var tagFilters = document.getElementById('tag-filters');
  var emptyState = document.getElementById('empty-state');
  var cards = Array.prototype.slice.call(list.querySelectorAll('.post-card'));
  var activeTag = '';

  function applyFilters() {
    var query = (searchInput.value || '').trim().toLowerCase();
    var visibleCount = 0;

    cards.forEach(function (card) {
      var title = card.dataset.title || '';
      var excerpt = card.dataset.excerpt || '';
      var tags = (card.dataset.tags || '').split(',');

      var matchesQuery = !query || title.includes(query) || excerpt.includes(query);
      var matchesTag = !activeTag || tags.includes(activeTag);

      var show = matchesQuery && matchesTag;
      card.hidden = !show;
      if (show) visibleCount++;
    });

    emptyState.hidden = visibleCount !== 0;
  }

  searchInput.addEventListener('input', applyFilters);

  tagFilters.addEventListener('click', function (e) {
    var btn = e.target.closest('.tag-filter');
    if (!btn) return;

    tagFilters.querySelectorAll('.tag-filter').forEach(function (b) {
      b.classList.remove('active');
    });
    btn.classList.add('active');
    activeTag = btn.dataset.tag || '';
    applyFilters();
  });
})();
