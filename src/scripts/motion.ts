/*
 * Page motion, optional: numbers marked data-count count up from zero to their
 * value when they first come into view, in under a second. It does nothing
 * when the visitor asks for reduced motion or when IntersectionObserver is
 * missing: the content is simply there.
 */

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function countUp() {
  const items = document.querySelectorAll<HTMLElement>('[data-count]');
  if (calm || !('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      run(entry.target as HTMLElement);
    }
  });
  for (const item of items) observer.observe(item);
}

function run(element: HTMLElement) {
  const final = element.textContent ?? '';
  const target = Number(element.dataset.count);
  const digits = Number(element.dataset.digits ?? 0);
  if (!Number.isFinite(target)) return;
  const format = new Intl.NumberFormat(document.documentElement.lang === 'pl' ? 'pl-PL' : 'en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  const start = performance.now();
  const duration = 700;
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = progress < 1 ? format.format(target * eased) : final;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

countUp();
