/* =====================================================================
   IVORY — Interfaz: menú móvil, cabecera al hacer scroll,
   sección activa en el menú y apariciones suaves.
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menú móvil ---------- */
  const btn = $('#menuBtn'), menu = $('#mnav');
  const setMenu = open => {
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.toggle('open', open));
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('menu-open', open);
    if (open) $('a', menu).focus({ preventScroll: true });
    else setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 380);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
  matchMedia('(min-width: 981px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  /* ---------- Cabecera compacta al bajar ---------- */
  const head = $('.masthead');
  const onScroll = () => head.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Sección activa en el menú ---------- */
  const links = [...document.querySelectorAll('.mainnav a, .mnav nav a')];
  const ids = [...new Set(links.map(a => a.getAttribute('href').slice(1)))];
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => {
        const on = a.getAttribute('href') === '#' + en.target.id;
        a.classList.toggle('on', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ids.forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });

  /* ---------- Apariciones suaves ---------- */
  if (reduce || !('IntersectionObserver' in window)) return;
  const targets = document.querySelectorAll('.assure > div, .sec-head, .group, .faq .lead, .faq details, footer .grid > div');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
})();
