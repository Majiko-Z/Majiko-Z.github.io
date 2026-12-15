(function () {
  var listEl = document.getElementById('posts-list');
  var metaEl = document.getElementById('posts-list-meta');
  var emptyEl = document.getElementById('posts-list-empty');
  var input = document.getElementById('posts-list-search-input');
  if (!listEl) return;

  var posts = [];
  var searchIndex = null;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function render(items) {
    if (!items.length) {
      listEl.innerHTML = '';
      metaEl.textContent = '共 0 篇文章';
      emptyEl.style.display = '';
      return;
    }
    emptyEl.style.display = 'none';
    metaEl.textContent = '共 ' + items.length + ' 篇文章';
    listEl.innerHTML = items.map(function (p) {
      return '<li class="posts-list-item' + (p.sticky > 0 ? ' is-sticky' : '') + '">' +
        '<div class="posts-list-title">' +
          '<span class="posts-list-time">' + escapeHtml(p.date) + '</span>' +
          (p.sticky > 0 ? '<span class="posts-list-sticky">置顶</span>' : '') +
          '<a href="' + p.url + '">' + escapeHtml(p.title) + '</a>' +
        '</div>' +
        (p.excerpt ? '<p class="posts-list-excerpt">' + escapeHtml(p.excerpt) + '…</p>' : '') +
      '</li>';
    }).join('');
  }

  function loadIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    return fetch('/search.json').then(function (r) { return r.json(); }).then(function (data) {
      searchIndex = {};
      (data || []).forEach(function (item) {
        try {
          var path = decodeURIComponent((item.url || '').replace(/^https?:\/\/[^/]+/, ''));
          searchIndex[path] = item;
        } catch (e) {}
      });
      return searchIndex;
    }).catch(function () {
      searchIndex = {};
      return searchIndex;
    });
  }

  function filter(q) {
    if (!q) return Promise.resolve(posts);
    return loadIndex().then(function (idx) {
      var needle = q.toLowerCase();
      return posts.filter(function (p) {
        var meta = idx[decodeURIComponent(p.url)] || {};
        var hay = (p.title + ' ' + (p.excerpt || '') + ' ' + (meta.content || '') + ' ' +
          (meta.tags || []).join(' ') + ' ' + (meta.categories || []).join(' ')).toLowerCase();
        return hay.indexOf(needle) !== -1;
      });
    });
  }

  var timer = null;
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      filter(input.value.trim()).then(render);
    }, 120);
  });

  fetch('/posts.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      posts = data || [];
      render(posts);
    })
    .catch(function () {
      metaEl.textContent = '文章列表加载失败';
    });
})();
