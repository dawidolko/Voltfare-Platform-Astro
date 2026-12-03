/*
 * Behaviour of every [data-carousel] slider: the previous and next buttons
 * scroll the track by most of its width (instantly under reduced motion) and
 * switch off at either end, kept in step with touch, trackpad and keyboard
 * scrolling. Snapping switches on only after the page has loaded: a
 * mandatory snap container settles with a scroll at first layout, and Chrome
 * then records no Largest Contentful Paint for the page.
 */

function setUp(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.carousel-track');
  const buttons = root.querySelectorAll<HTMLButtonElement>('.carousel-button');
  if (!track) return;
  const update = () => {
    const atStart = track.scrollLeft <= 4;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    buttons.forEach((button) => {
      button.disabled = button.dataset.dir === '-1' ? atStart : atEnd;
    });
  };
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({
        left: Number(button.dataset.dir) * track.clientWidth * 0.85,
        behavior: reduce ? 'auto' : 'smooth',
      });
    });
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
  const snap = () => requestAnimationFrame(() => track.classList.add('snap'));
  if (document.readyState === 'complete') snap();
  else window.addEventListener('load', snap, { once: true });
}

document.querySelectorAll<HTMLElement>('[data-carousel]').forEach(setUp);
