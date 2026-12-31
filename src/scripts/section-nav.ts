/*
 * Scroll-spy for the section navigation. An IntersectionObserver watches
 * every section the list links to; the one crossing the reading line near the
 * top of the viewport becomes the current one: its link gets
 * aria-current="location", the indicator slides under its tab, the small-screen
 * bar shows its name and the URL hash follows with replaceState. Back above
 * the first section, the first one is current again. Choosing a link on a
 * small screen closes the list. Escape closes it too.
 */

export function initSectionNav() {
  const nav = document.querySelector<HTMLElement>('[data-section-nav]');
  if (!nav) return;
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-section-link]')];
  const toggle = nav.querySelector<HTMLButtonElement>('[data-section-toggle]');
  const current = nav.querySelector<HTMLElement>('[data-section-current]');
  const indicator = nav.querySelector<HTMLElement>('[data-section-indicator]');
  const targets = links
    .map((link) => document.getElementById(link.dataset.sectionLink ?? ''))
    .filter((item): item is HTMLElement => item instanceof HTMLElement);
  if (targets.length === 0) return;

  const setOpen = (open: boolean) => {
    nav.toggleAttribute('data-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
  };

  const activate = (id: string, updateHash: boolean) => {
    for (const link of links) {
      if (link.dataset.sectionLink === id) {
        link.setAttribute('aria-current', 'location');
        if (current) current.textContent = link.textContent?.trim() ?? '';
        if (indicator) {
          indicator.style.setProperty('--indicator-x', `${link.offsetLeft}px`);
          indicator.style.setProperty('--indicator-w', `${link.offsetWidth}px`);
          nav.setAttribute('data-ready', '');
        }
      } else {
        link.removeAttribute('aria-current');
      }
    }
    if (updateHash && location.hash !== `#${id}`) {
      history.replaceState(null, '', `#${id}`);
    }
  };

  const visible = new Set<string>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id);
        else visible.delete(entry.target.id);
      }
      const first = targets.find((target) => visible.has(target.id));
      if (first) activate(first.id, window.scrollY > 40);
      else if (targets[0].getBoundingClientRect().top > 140) activate(targets[0].id, false);
    },
    { rootMargin: '-140px 0px -55% 0px', threshold: 0 },
  );
  for (const target of targets) observer.observe(target);

  activate(targets[0].id, false);
  toggle?.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
  });
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggle.focus();
    }
  });
}
