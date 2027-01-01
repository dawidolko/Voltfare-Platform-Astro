/*
 * Float tuck: keeps the floating buttons (support, accessibility) off the text on phones. One
 * self-contained file without dependencies: copy it to public/ and load it on every page, after
 * the scripts that add the buttons:
 *
 *   <script src="/float-tuck.js" defer></script>
 *
 * Below 640 px the buttons stand in the right corner, where lines of text end, instead of on the
 * left, where every line begins; the notice of the installable app (.pwa-toast) then leaves the
 * right corner free instead of the left one. The buttons slide under the bottom edge while the
 * page is scrolled down. They come back on scrolling up, at the top, at the end of the page and
 * as soon as one of them gets the keyboard focus. They are only moved, never hidden or resized,
 * so they stay in the tab order and keep their full target size, and an open panel is never
 * moved. With reduced motion the same happens without the slide. From 640 px up nothing changes.
 *
 * The side is changed with the buttons' own classes (supb--left to supb--right) and styles are
 * set from the script property by property, which a strict Content-Security-Policy allows. On the
 * script tag, data-selector replaces the list of roots, data-max the width in pixels, and
 * data-side="keep" leaves the buttons in their corner.
 */
(function () {
  var data = (document.currentScript && document.currentScript.dataset) || {};
  var SELECTOR = data.selector || '.supb, .a11yp';
  var phone = window.matchMedia('(max-width: ' + ((Number(data.max) || 640) - 0.02) + 'px)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var STEP = 12;
  var EDGE = 48;
  var tucked = false;
  var anchor = 0;
  var queued = false;

  function roots() {
    return Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
  }

  function busy(root) {
    return root.contains(document.activeElement) || root.querySelector('[aria-expanded="true"]');
  }

  function swap(root, from, to) {
    Array.prototype.slice.call(root.classList).forEach(function (name) {
      if (name.slice(-from.length) === from)
        root.classList.replace(name, name.slice(0, -from.length) + to);
    });
  }

  function side() {
    roots().forEach(function (root) {
      if (phone.matches && root.matches('[class*="--left"]')) {
        swap(root, '--left', '--right');
        root.setAttribute('data-float-moved', '');
      } else if (!phone.matches && root.hasAttribute('data-float-moved')) {
        swap(root, '--right', '--left');
        root.removeAttribute('data-float-moved');
      }
    });
    var toast = document.querySelector('.pwa-toast');
    if (toast)
      toast.style.insetInline = document.querySelector('[data-float-moved]') ? '16px 76px' : '';
  }

  function place(next) {
    var list = roots();
    if (next && list.some(busy)) next = false;
    if (next === tucked) return;
    tucked = next;
    list.forEach(function (root) {
      root.style.transition = still.matches ? 'none' : 'transform 200ms ease';
      root.style.transform = next ? 'translateY(10rem)' : '';
    });
  }

  function update() {
    queued = false;
    var end = document.documentElement.scrollHeight - window.innerHeight;
    var y = Math.max(0, Math.min(window.scrollY, end));
    if (!phone.matches || y < EDGE || end - y < EDGE) {
      anchor = y;
      place(false);
    } else if (y > anchor + STEP) {
      anchor = y;
      place(true);
    } else if (y < anchor - STEP) {
      anchor = y;
      place(false);
    } else if (tucked ? y > anchor : y < anchor) {
      anchor = y;
    }
  }

  function queue() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }

  anchor = window.scrollY;
  if (data.side !== 'keep') {
    side();
    if (phone.addEventListener) phone.addEventListener('change', side);
    new MutationObserver(side).observe(document.body, { childList: true });
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  document.addEventListener('focusin', function (event) {
    if (tucked && event.target.closest && event.target.closest(SELECTOR)) place(false);
  });
})();
