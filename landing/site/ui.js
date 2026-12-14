/* Comportements partagés : navigation mobile, en-tête au défilement, apparitions. */
(() => {
  document.documentElement.classList.remove('no-js');
  const nav = document.querySelector('[data-nav]');
  if (nav) {
    const burger = nav.querySelector('.site-nav__burger');
    const sheet = nav.querySelector('.site-nav__sheet');
    const setOpen = open => {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      sheet.hidden = !open;
      if (open) sheet.querySelector('a')?.focus({ preventScroll: true });
    };
    burger?.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') !== 'true'));
    sheet?.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && burger?.getAttribute('aria-expanded') === 'true') { setOpen(false); burger.focus(); }
    });
    matchMedia('(min-width: 901px)').addEventListener('change', event => { if (event.matches) setOpen(false); });
    const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-in'); io.unobserve(entry.target); }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('is-in'));

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
