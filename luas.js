(function () {
  'use strict';
  var chapters = Array.from(document.querySelectorAll('.docs-chapter'));
  var links = Array.from(document.querySelectorAll('[data-doc-link]'));
  if (!chapters.length) return;
  var search = document.getElementById('docs-search');
  var menu = document.getElementById('docs-navigation');
  var menuToggle = document.querySelector('.docs-menu-toggle');
  var pagination = document.querySelector('.docs-pagination');
  var status = document.querySelector('.docs-copy-status');
  var content = document.getElementById('docs-content');
  document.body.classList.add('docs-enhanced');

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.querySelector('span').textContent = open ? '\u2212' : '+';
  }

  function showChapter(focus) {
    var id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (error) { id = ''; }
    var index = chapters.findIndex(function (chapter) { return chapter.id === id; });
    if (index < 0) index = 0;
    chapters.forEach(function (chapter, i) { chapter.hidden = i !== index; });
    links.forEach(function (link, i) {
      if (i === index) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.title = chapters[index].dataset.title + ' / aurahook luas';
    var previous = pagination.querySelector('.docs-previous');
    var next = pagination.querySelector('.docs-next');
    previous.hidden = index === 0;
    next.hidden = index === chapters.length - 1;
    if (index > 0) {
      previous.href = '#' + chapters[index - 1].id;
      previous.querySelector('strong').textContent = chapters[index - 1].dataset.title;
    }
    if (index < chapters.length - 1) {
      next.href = '#' + chapters[index + 1].id;
      next.querySelector('strong').textContent = chapters[index + 1].dataset.title;
    }
    pagination.hidden = false;
    if (focus) {
      setMenu(false);
      content.focus({ preventScroll: true });
      content.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  var searchIndex = chapters.map(function (chapter) {
    return (chapter.dataset.title + ' ' + chapter.textContent).toLowerCase();
  });
  search.addEventListener('input', function () {
    var words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var count = 0;
    links.forEach(function (link, index) {
      var matched = words.every(function (word) { return searchIndex[index].includes(word); });
      link.hidden = !matched;
      if (matched) count += 1;
    });
    document.querySelectorAll('.docs-nav-group').forEach(function (group) {
      group.hidden = !Array.from(group.querySelectorAll('a')).some(function (link) { return !link.hidden; });
    });
    document.querySelector('.docs-no-results').hidden = count > 0;
  });
  search.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      var first = links.find(function (link) { return !link.hidden; });
      if (first) first.click();
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) {
      event.preventDefault();
      setMenu(true);
      search.focus();
    }
  });
  menuToggle.addEventListener('click', function () { setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'); });
  window.addEventListener('hashchange', function () { showChapter(true); });
  links.forEach(function (link) {
    link.addEventListener('click', function () {
      if (link.hash === location.hash) showChapter(true);
    });
  });

  function escapeHTML(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function highlightLua(text) {
    var tokens = /(?:--[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:local|function|end|if|then|else|elseif|return|true|false|nil|for|in|do|while|not|and|or|break)\b|\b\d+(?:\.\d+)?\b)/g;
    var output = '';
    var last = 0;
    text.replace(tokens, function (token, offset) {
      output += escapeHTML(text.slice(last, offset));
      var kind = token.startsWith('--') ? 'comment' : /^["']/.test(token) ? 'string' : /^\d/.test(token) ? 'number' : 'keyword';
      output += '<span class="lua-' + kind + '">' + escapeHTML(token) + '</span>';
      last = offset + token.length;
      return token;
    });
    return output + escapeHTML(text.slice(last));
  }
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    var field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(field);
    field.select();
    var copied = document.execCommand('copy');
    field.remove();
    if (!copied) throw new Error('Clipboard unavailable');
  }
  document.querySelectorAll('.docs-chapter pre').forEach(function (pre) {
    var code = pre.querySelector('code');
    var source = code.textContent.replace(/\n$/, '');
    var lua = code.classList.contains('language-lua');
    var frame = document.createElement('div');
    frame.className = 'docs-code-frame';
    var bar = document.createElement('div');
    bar.className = 'docs-code-header';
    var language = document.createElement('span');
    language.textContent = lua ? 'Lua' : 'Workspace';
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'docs-copy';
    copy.textContent = 'Copy';
    copy.setAttribute('aria-label', 'Copy ' + (lua ? 'Lua example' : 'folder path'));
    copy.addEventListener('click', async function () {
      try {
        await copyText(source);
        copy.textContent = 'Copied';
        status.textContent = 'Copied to clipboard.';
        setTimeout(function () { copy.textContent = 'Copy'; }, 1800);
      } catch (error) {
        status.textContent = 'Select the example text to copy it manually.';
      }
    });
    bar.append(language, copy);
    pre.parentNode.insertBefore(frame, pre);
    frame.append(bar, pre);
    if (lua) code.innerHTML = highlightLua(code.textContent);
  });
  showChapter(false);
})();
