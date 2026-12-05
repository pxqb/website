// Normalize explicit index filenames on the published site.
(function () {
  if (/^\/(?:media\/|luas\/|terms\/|purchase\/)?index\.html$/.test(location.pathname)) {
    history.replaceState(history.state, '', location.pathname.slice(0, -'index.html'.length) + location.search + location.hash);
  }
})();

// aurahook v2 — shared behaviour: nav state, scroll reveals, payment dialog.

(function () {
  var nav = document.querySelector('.nav');

  if (nav) {
    var setScrolled = function () {
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    setScrolled();
    window.addEventListener('scroll', setScrolled, { passive: true });
  }

  // Stagger children of every reveal group, then reveal on intersection.
  document.querySelectorAll('.reveal-group').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty('--i', i);
    });
  });


  // Ease mouse-wheel steps while preserving native touch, keyboard and nested scrolling.
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var scrollFrame = 0;
  var scrollTarget = window.scrollY;
  var previousFrame = 0;

  function stopSmoothScroll() {
    if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    previousFrame = 0;
    scrollTarget = window.scrollY;
  }

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function stepScroll(time) {
    var elapsed = previousFrame ? Math.min(time - previousFrame, 64) : 16.67;
    previousFrame = time;
    scrollTarget = Math.max(0, Math.min(scrollTarget, maxScroll()));
    var difference = scrollTarget - window.scrollY;
    if (Math.abs(difference) < 0.5) {
      window.scrollTo({ top: scrollTarget, behavior: 'instant' });
      scrollFrame = 0;
      previousFrame = 0;
      return;
    }
    var progress = 1 - Math.exp(-elapsed / 75);
    var step = Math.sign(difference) * Math.max(1, Math.abs(difference * progress));
    window.scrollTo({ top: window.scrollY + step, behavior: 'instant' });
    scrollFrame = window.requestAnimationFrame(stepScroll);
  }

  function nestedScroller(target, direction) {
    var element = target instanceof Element ? target : null;
    while (element && element !== document.body && element !== document.documentElement) {
      var overflow = window.getComputedStyle(element).overflowY;
      if (/(auto|scroll|overlay)/.test(overflow) && element.scrollHeight > element.clientHeight + 1) {
        if ((direction > 0 && element.scrollTop + element.clientHeight < element.scrollHeight - 1) ||
            (direction < 0 && element.scrollTop > 0)) return true;
      }
      element = element.parentElement;
    }
    return false;
  }

  window.addEventListener('wheel', function (event) {
    if (event.defaultPrevented || !event.cancelable || reducedMotion.matches || event.ctrlKey || event.metaKey ||
        !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
        (event.deltaMode === 0 && Math.abs(event.deltaY) < 40) || nestedScroller(event.target, event.deltaY)) {
      stopSmoothScroll();
      return;
    }
    var distance = event.deltaY;
    if (event.deltaMode === 1) distance *= 24;
    if (event.deltaMode === 2) distance *= window.innerHeight;
    if (!scrollFrame) scrollTarget = window.scrollY;
    var nextTarget = Math.max(0, Math.min(scrollTarget + distance, maxScroll()));
    if (!scrollFrame && nextTarget === window.scrollY) return;
    event.preventDefault();
    scrollTarget = nextTarget;
    if (!scrollFrame) scrollFrame = window.requestAnimationFrame(stepScroll);
  }, { passive: false });

  window.addEventListener('pointerdown', stopSmoothScroll, { passive: true });
  window.addEventListener('touchstart', stopSmoothScroll, { passive: true });
  window.addEventListener('hashchange', stopSmoothScroll);
  document.addEventListener('click', function (event) {
    if (event.target instanceof Element && event.target.closest('a')) stopSmoothScroll();
  });
  document.addEventListener('keydown', function (event) {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab'].includes(event.key)) {
      stopSmoothScroll();
    }
  });
  reducedMotion.addEventListener('change', stopSmoothScroll);

  var targets = document.querySelectorAll('.reveal, .reveal-group');

  if (!('IntersectionObserver' in window)) {
    targets.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });

  targets.forEach(function (el) { observer.observe(el); });
})();
