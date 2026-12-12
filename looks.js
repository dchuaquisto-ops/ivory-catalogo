/* =====================================================================
   IVORY — Catálogo «Pruébate el look»
   Tres salas con el mismo funcionamiento: Looks, Accesorios y Perfumes.
   La fila se recorre con el mouse (o deslizando en el celular); lo del centro
   se ve nítido y su detalle aparece en el panel derecho.
   ===================================================================== */

/* ---------- DATOS ----------
   Todo el contenido (prendas, colores, looks, accesorios, perfumes, packs y lo que está agotado)
   vive en datos.js y se edita desde el panel admin.html.
   Si el administrador tiene cambios sin publicar en este navegador, se muestran aquí como vista previa. */
const BORRADOR = 'ivory-admin-borrador';
let D = window.IVORY_DATOS, preview = false;
try { const b = localStorage.getItem(BORRADOR); if (b) { D = JSON.parse(b); preview = true; } } catch (e) {}

const WHATSAPP = D.whatsapp || '';
const waLink = text => `https://wa.me/${WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const PRENDAS = D.prendas;
const LOOKS = D.looks || [];
const ROPA = (D.ropa || []).filter(p => p.colors && p.colors.length);
const ACCESORIOS = D.accesorios || [];
const PERFUMES = D.perfumes || [];
const PACKS = (D.packs || []).filter(pk => PRENDAS[pk.prenda]);

/* ---------- STOCK ---------- */
const color = (kind, id) => PRENDAS[kind].colors.find(c => c.id === id) || { id, name: id, img: '', agotado: true };
const sizeOut = (kind, t) => PRENDAS[kind].agotado || (PRENDAS[kind].tallasAgotadas || []).includes(t);
const allSizesOut = kind => PRENDAS[kind].sizes.every(t => sizeOut(kind, t));
const colorOut = (kind, id) => PRENDAS[kind].agotado || color(kind, id).agotado || allSizesOut(kind);

/* =====================================================================
   UTILIDADES
   ===================================================================== */
const $ = (s, root = document) => root.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const pad2 = n => String(n).padStart(2, '0');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const src = (kind, id) => color(kind, id).img;
const money = p => p ? `S/ ${p}` : 'Consultar';
const restart = el => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };

/* =====================================================================
   FICHA EN CELULAR — al tocar una prenda se abre a pantalla completa con
   solo su información (el mismo panel de la derecha, movido a la ficha).
   «Volver» o el botón atrás del celular la cierran.
   ===================================================================== */
const MOBILE = matchMedia('(max-width:980px)');
const sheet = document.createElement('div');
sheet.className = 'sheet'; sheet.hidden = true;
sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
sheet.innerHTML = `<div class="sheet-bar"><button type="button" class="sheet-back"><span aria-hidden="true">←</span> Volver</button><span class="sheet-title"></span></div>
  <div class="sheet-body"><div class="sheet-hero"></div></div>`;
document.body.appendChild(sheet);
const sheetBody = $('.sheet-body', sheet), sheetHero = $('.sheet-hero', sheet);
let sheetHome = null, sheetTimer = 0, sheetY = 0;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const sheetHeroFor = {};   // cada sala puede poner una imagen grande arriba (los looks)
function restorePanel() {
  clearTimeout(sheetTimer);
  if (sheetHome) {
    sheetHome.parent.insertBefore(sheetHome.panel, sheetHome.next); sheetHome = null;
    scrollTo(0, sheetY);   // la página vuelve exactamente donde estaba
  }
  sheet.hidden = true;
}
function openSheet(sec, i) {
  restorePanel();
  sheetY = scrollY;
  const panel = $('.panel', sec);
  sheetHome = { panel, parent: panel.parentNode, next: panel.nextSibling };
  const hero = sheetHeroFor[sec.id] ? sheetHeroFor[sec.id](i) : '';
  sheetHero.innerHTML = hero; sheetHero.hidden = !hero;
  $('.sheet-title', sheet).textContent = sec.getAttribute('aria-label') || '';
  sheetBody.appendChild(panel);
  sheetBody.scrollTop = 0;
  sheet.hidden = false;
  sheetBody.scrollTop = 0;
  requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('open')));
  document.documentElement.classList.add('sheet-open');
  if (!(history.state && history.state.ficha)) history.pushState({ ficha: 1 }, '');
  $('.sheet-back', sheet).focus({ preventScroll: true });
  tilt.gy = tilt.gx = 0;
  storyStart();
}
function closeSheet(fromBack) {
  if (!sheetHome || !sheet.classList.contains('open')) return;
  sheet.classList.remove('open');
  document.documentElement.classList.remove('sheet-open');
  sheetTimer = setTimeout(restorePanel, reduce ? 0 : 340);
  if (!fromBack && history.state && history.state.ficha) history.back();
}
$('.sheet-back', sheet).addEventListener('click', () => closeSheet(false));
addEventListener('popstate', () => closeSheet(true));
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(false); });
MOBILE.addEventListener('change', e => { if (!e.matches) closeSheet(false); });
// El botón de WhatsApp abre otra app: la ficha se queda abierta para volver a ella.

/* ---------- Giro 3D de la foto en la ficha ----------
   Deslizar el dedo a los lados gira la foto en 3D (con brillo que se mueve).
   En Android también responde al inclinar el celular. Al soltar vuelve al centro. */
const TILT = '.sheet .st-visual';
const tilt = { el: null, drag: null, ry: 0, rx: 0, gy: 0, gx: 0, base: null };
function tiltApply(el, ry, rx) {
  el.style.transform = `rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg)`;
  el.style.setProperty('--glare', `${(50 - ry * 1.6).toFixed(1)}%`);
  el.style.setProperty('--shade', (Math.abs(ry) / 45 * 0.35).toFixed(3));
}
function tiltReady() {   // se llama al abrir la ficha: prepara la foto y la mueve un poco para avisar
  const el = $(TILT); tilt.base = null; if (!el || reduce) return;
  el.classList.add('tilt');
  if (!$('.glare', el)) el.insertAdjacentHTML('beforeend', `${el.classList.contains('st-photo') ? '<span class="glare" aria-hidden="true"></span>' : ''}<span class="spin-hint" aria-hidden="true">↔ Desliza para girar</span>`);
  el.classList.remove('sway'); void el.offsetWidth; el.classList.add('sway');
}
sheet.addEventListener('pointerdown', e => {
  const el = e.target.closest(TILT); if (!el || reduce) return;
  el.classList.remove('sway'); el.classList.add('drag', 'used');
  tilt.el = el; tilt.drag = { x: e.clientX, y: e.clientY, ry: tilt.ry, rx: tilt.rx };
});
sheet.addEventListener('pointermove', e => {
  if (!tilt.drag) return;
  const d = tilt.drag;
  tilt.ry = clamp(d.ry + (e.clientX - d.x) * 0.4, -55, 55);
  tilt.rx = e.pointerType === 'mouse' ? clamp(d.rx - (e.clientY - d.y) * 0.25, -20, 20) : 0;
  tiltApply(tilt.el, tilt.ry, tilt.rx);
});
const tiltEnd = () => {
  if (!tilt.drag) return;
  tilt.drag = null; tilt.ry = tilt.rx = 0;
  tilt.el.classList.remove('drag'); tiltApply(tilt.el, tilt.gy, tilt.gx);   // vuelve al centro con suavidad
};
sheet.addEventListener('pointerup', tiltEnd); sheet.addEventListener('pointercancel', tiltEnd);
// Inclinar el celular (Android; en iPhone Safari pide permiso, así que ahí solo funciona con el dedo)
addEventListener('deviceorientation', e => {
  if (reduce || !sheet.classList.contains('open') || tilt.drag || e.gamma == null) return;
  const el = $(TILT); if (!el) return;
  if (!tilt.base) tilt.base = { b: e.beta, g: e.gamma };
  tilt.gy += (clamp((e.gamma - tilt.base.g) * 0.9, -22, 22) - tilt.gy) * 0.25;
  tilt.gx += (clamp(-(e.beta - tilt.base.b) * 0.5, -12, 12) - tilt.gx) * 0.25;
  if (Math.abs(tilt.gy) > 3) el.classList.remove('sway');
  if (!el.classList.contains('sway')) { el.classList.add('drag'); tiltApply(el, tilt.gy, tilt.gx); }
});

/* ---------- Historia de la ficha ----------
   Al abrir, la prenda se arma con partículas doradas. Al deslizar hacia arriba la «cámara»
   se acerca al detalle, aparecen textos grandes y el fondo pasa de oscuro a claro.
   Debajo sigue la información para pedir (tallas, precio y WhatsApp). */
const storyHTML = ({ visual, photo, cat, name, lines, desc }) => `<div class="story">
  <div class="st-stage">
    <div class="st-light" aria-hidden="true"></div>
    <div class="st-zoom"><div class="st-visual${photo ? ' st-photo' : ''}">${visual}</div></div>
    <canvas class="st-burst" aria-hidden="true"></canvas>
    <div class="st-copy st-c1"><span class="eyebrow">IVORY · ${esc(cat)}</span><h2>${esc(name)}</h2></div>
    <div class="st-copy st-c2">${lines.map((t, k) => `<p style="--k:${k}">${esc(t)}</p>`).join('')}</div>
    <div class="st-copy st-c3"><p>${esc(desc)}</p></div>
    <span class="st-down" aria-hidden="true">Desliza hacia arriba</span>
  </div></div>`;
const photoStory = (p, img, cat) => storyHTML({ visual: `<img class="st-img" src="${esc(img)}" alt="${esc(p.name)}">`, photo: true, cat,
  name: p.name, lines: String(p.detail || '').split('·').map(t => t.trim()).filter(Boolean), desc: p.desc || '' });
function storyFrame() {
  const st = $('.story', sheet); if (!st) return;
  const H = $('.st-stage', st).offsetHeight;
  const p = clamp(sheetBody.scrollTop / Math.max(1, st.offsetHeight - H));
  const seg = (a, b) => clamp((p - a) / (b - a));
  const zIn = seg(0.2, 0.52), zOut = seg(0.6, 0.84);
  $('.st-zoom', st).style.transform = `translateY(${((zIn - zOut) * 10).toFixed(2)}%) scale(${(1 + 0.7 * zIn - 0.68 * zOut).toFixed(3)})`;
  st.style.setProperty('--c1', (1 - seg(0.06, 0.2)).toFixed(3));
  st.style.setProperty('--c2', (seg(0.26, 0.38) * (1 - seg(0.54, 0.62))).toFixed(3));
  st.style.setProperty('--c2y', ((1 - seg(0.26, 0.4)) * 30).toFixed(1) + 'px');
  st.style.setProperty('--light', seg(0.6, 0.78).toFixed(3));
  st.style.setProperty('--c3', seg(0.74, 0.88).toFixed(3));
  st.style.setProperty('--down', (1 - seg(0, 0.05)).toFixed(3));
}
sheetBody.addEventListener('scroll', () => requestAnimationFrame(storyFrame), { passive: true });
async function storyStart() {
  const st = $('.story', sheet); if (!st) { tiltReady(); return; }
  const H = sheetBody.clientHeight;
  $('.st-stage', st).style.height = H + 'px';
  st.style.height = (H * (reduce ? 1 : 3.1)) + 'px';
  sheetBody.scrollTop = 0;   // cada ficha empieza arriba (no recuerda la anterior)
  storyFrame();
  const vis = $('.st-visual', st), imgs = [...vis.querySelectorAll('img')];
  if (!reduce && imgs.length) {
    vis.style.opacity = 0;
    await Promise.race([Promise.all(imgs.map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, 900))]);
    if (!st.isConnected) return;
    await burst(st, vis, imgs).catch(() => {});
    vis.style.opacity = '';
  }
  if (st.isConnected) tiltReady();
}
// La prenda se arma con partículas: cada punto toma el color real de la foto y vuela a su lugar
function burst(st, vis, imgs) {
  const cv = $('.st-burst', st), stage = $('.st-stage', st), sr = stage.getBoundingClientRect();
  const W = Math.round(sr.width), Hh = Math.round(sr.height), dpr = Math.min(2, devicePixelRatio || 1);
  const off = document.createElement('canvas'); off.width = W; off.height = Hh;
  const o = off.getContext('2d', { willReadFrequently: true });
  imgs.forEach(im => {
    const r = im.getBoundingClientRect(); if (!im.naturalWidth || !r.width) return;
    if (getComputedStyle(im).objectFit === 'cover') {   // la foto recortada como se ve en pantalla
      const k = Math.max(r.width / im.naturalWidth, r.height / im.naturalHeight), sw = r.width / k, sh = r.height / k;
      o.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, r.left - sr.left, r.top - sr.top, r.width, r.height);
    } else o.drawImage(im, r.left - sr.left, r.top - sr.top, r.width, r.height);
  });
  let data; try { data = o.getImageData(0, 0, W, Hh).data; } catch (e) { return Promise.resolve(); }
  const step = W > 420 ? 6 : 5, P = [], R = Math.max(W, Hh) * 0.75;
  for (let y = 0; y < Hh; y += step) for (let x = 0; x < W; x += step) {
    const k = (y * W + x) * 4; if (data[k + 3] < 60) continue;
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * R;
    P.push({ x, y, sx: x + Math.cos(a) * d, sy: y + Math.sin(a) * d - 40, d: Math.random() * 0.35 + (1 - y / Hh) * 0.12,
      c: `rgb(${data[k]},${data[k + 1]},${data[k + 2]})`, g: Math.random() < 0.22 });
  }
  if (!P.length) return Promise.resolve();
  cv.width = W * dpr; cv.height = Hh * dpr;
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const T = 1250, t0 = performance.now(), s = step * 0.9;
  return new Promise(res => {
    const tick = now => {
      if (!st.isConnected) return res();
      const t = (now - t0) / T;
      ctx.clearRect(0, 0, W, Hh);
      for (const q of P) {
        const u = clamp((t - q.d) / 0.55), e = 1 - Math.pow(1 - u, 3);
        ctx.globalAlpha = Math.min(1, 0.15 + u * 1.6);
        ctx.fillStyle = q.g && u < 0.85 ? '#d9b77c' : q.c;
        ctx.fillRect(q.sx + (q.x - q.sx) * e, q.sy + (q.y - q.sy) * e, s, s);
      }
      if (t < 1.02) return requestAnimationFrame(tick);
      vis.style.transition = 'opacity .45s'; vis.style.opacity = '';
      cv.style.transition = 'opacity .45s'; cv.style.opacity = 0;
      setTimeout(() => { ctx.clearRect(0, 0, W, Hh); cv.style.opacity = ''; cv.style.transition = ''; vis.style.transition = ''; res(); }, 460);
    };
    requestAnimationFrame(tick);
  });
}

/* =====================================================================
   SALA: fila que sigue al mouse (reutilizable)
   ===================================================================== */
const rooms = [];
function createRoom(sec, items, { render, onActive, gapK = 1.18 }) {
  const stage = $('.stage', sec), track = $('.track', sec), dot = $('.dot', sec), N = items.length;
  if (!N) {   // sala vacía: se oculta junto con sus enlaces
    sec.hidden = true;
    document.querySelectorAll(`a[href="#${sec.id}"]`).forEach(a => a.hidden = true);
    return { frame() {}, key() {}, active: -1 };
  }
  track.innerHTML = items.map(render).join('');
  const figs = [...track.children];
  figs.forEach((f, i) => { f.dataset.i = i; });
  $('.t', sec).textContent = pad2(N);
  const S = { pos: 0, target: 0, vel: 0, active: -1, drag: null, moved: false };
  const mouse = { x: 0, y: 0, dx: 0, dy: 0, in: false };
  const gap = () => figs[0].offsetWidth * (innerWidth <= 560 ? gapK + 0.12 : gapK);

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    if (e.pointerType !== 'mouse') return;
    if (!mouse.in) { mouse.dx = mouse.x; mouse.dy = mouse.y; }
    mouse.in = true;
    const onUi = e.target.closest('.rooms, .intro');
    dot.classList.toggle('on', !onUi);
    if (onUi) return;
    S.target = clamp((mouse.x - r.width * 0.12) / (r.width * 0.76)) * (N - 1);
    const over = e.target.closest('[data-i]');
    dot.classList.toggle('big', !!over && +over.dataset.i === S.active);
  });
  stage.addEventListener('pointerleave', () => { mouse.in = false; dot.classList.remove('on', 'big'); S.target = Math.round(S.target); });
  stage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || e.target.closest('a,button')) return;
    S.drag = { x: e.clientX, start: S.target }; S.moved = false;
  });
  addEventListener('pointermove', e => {
    if (!S.drag) return;
    const dx = e.clientX - S.drag.x; if (Math.abs(dx) > 6) S.moved = true;
    S.target = clamp(S.drag.start - dx / (gap() * 1.1), 0, N - 1);
  });
  const endDrag = () => { if (!S.drag) return; S.target = Math.round(S.target); S.drag = null; setTimeout(() => S.moved = false, 0); };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  track.addEventListener('click', e => {
    const f = e.target.closest('[data-i]'); if (!f || S.moved) return;
    const i = +f.dataset.i;
    if (!MOBILE.matches) { S.target = i; return; }
    // Celular: centra la prenda tocada y abre su ficha a pantalla completa
    S.target = S.pos = i;
    if (S.active !== i) { S.active = i; $('.n', sec).textContent = pad2(i + 1); onActive(i); }
    openSheet(sec, i);
  });

  function frame() {
    const r = sec.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const prev = S.pos;
    S.pos = reduce || S.drag ? S.target : S.pos + (S.target - S.pos) * 0.085;
    if (Math.abs(S.target - S.pos) < 0.0008) S.pos = S.target;
    S.vel += ((S.pos - prev) - S.vel) * 0.3;
    const G = gap(), speed = Math.abs(S.vel);
    figs.forEach((f, i) => {
      const d = i - S.pos, ad = Math.abs(d);
      const s = 1 - Math.min(ad, 4) * 0.035;
      const blur = Math.min(9, Math.max(0, ad - 0.35) * 2.6 + speed * 40);
      f.style.transform = `translateX(-50%) translateX(${(d * G).toFixed(1)}px) scale(${s.toFixed(4)})`;
      f.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      f.style.opacity = clamp(1 - Math.max(0, ad - 2.6) * 0.5).toFixed(3);
      f.style.zIndex = 20 - Math.round(ad);
    });
    const active = Math.round(S.pos);
    if (active !== S.active) { S.active = active; $('.n', sec).textContent = pad2(active + 1); onActive(active); }
    mouse.dx += (mouse.x - mouse.dx) * 0.25; mouse.dy += (mouse.y - mouse.dy) * 0.25;
    dot.style.transform = `translate(${mouse.dx.toFixed(1)}px,${mouse.dy.toFixed(1)}px)`;
    const bar = $('.bar i', sec), w = 100 / N;
    bar.style.left = (S.pos * w).toFixed(2) + '%'; bar.style.width = w.toFixed(2) + '%';
  }
  function key(e) {
    const r = sec.getBoundingClientRect(); if (r.top > innerHeight * 0.4 || r.bottom < innerHeight * 0.6) return;
    if (e.key === 'ArrowLeft') S.target = Math.max(0, Math.round(S.target) - 1);
    if (e.key === 'ArrowRight') S.target = Math.min(N - 1, Math.round(S.target) + 1);
  }
  const room = { frame, key, get active() { return S.active; } };
  rooms.push(room);
  return room;
}

/* =====================================================================
   SALA 1 — LOOKS
   ===================================================================== */
const figureHTML = l => `<img class="top" src="${esc(src('sueter', l.sueter))}" alt="" decoding="async"><img class="pants" src="${esc(src('cargo', l.cargo))}" alt="" decoding="async">`;
const KINDS = ['sueter', 'cargo'];
const sel = LOOKS.map(l => Object.fromEntries(KINDS.map(k => [k, { on: !colorOut(k, l[k]), size: null }])));
const lookOut = l => KINDS.filter(k => colorOut(k, l[k])).length;
const looksRoom = createRoom($('#looks'), LOOKS, {
  render: l => {
    const out = lookOut(l);
    return `<div class="look${out === KINDS.length ? ' sold' : ''}" role="button" tabindex="-1"
    aria-label="Look ${esc(l.name)}: ${PRENDAS.sueter.short} ${esc(color('sueter', l.sueter).name.toLowerCase())} y ${PRENDAS.cargo.short} ${esc(color('cargo', l.cargo).name.toLowerCase())}${out ? ' (agotado)' : ''}">
    <span class="shadow"></span><span class="wall">${figureHTML(l)}</span>${figureHTML(l)}${out ? `<span class="soldtag">${out === KINDS.length ? 'Agotado' : 'Pieza agotada'}</span>` : ''}</div>`;
  },
  onActive: showLook,
});

sheetHeroFor.looks = i => {
  const l = LOOKS[i];
  return storyHTML({ visual: `<div class="sheet-look">${figureHTML(l)}</div>`, cat: 'Looks', name: `Look ${l.name}`,
    lines: KINDS.map(k => `${PRENDAS[k].short} ${color(k, l[k]).name.toLowerCase()}`),
    desc: 'Dos piezas pensadas para ir juntas. Elige tus tallas y pídelo por WhatsApp.' });
};
function showLook(i) {
  const l = LOOKS[i];
  $('#lookName').textContent = l.name;
  $('#pieces').innerHTML = KINDS.map((kind, k) => {
    const P = PRENDAS[kind], c = color(kind, l[kind]), st = sel[i][kind], out = colorOut(kind, c.id);
    return `<article class="piece${st.on ? '' : ' out'}${out ? ' soldout' : ''}" data-kind="${kind}">
      <div class="thumb"><b>${k + 1}</b><img src="${esc(c.img)}" alt=""></div>
      <div>
        <span class="eyebrow">IVORY · ${esc(P.short)}</span>
        <h3>${esc(P.label)} ${esc(c.name.toLowerCase())}</h3>
        <span class="pr">${out ? '<span class="sold-lbl">Agotado</span>' : `S/ ${P.price}`}</span>
        <div class="sizes" role="group" aria-label="Talla">${P.sizes.map(t => {
          const no = out || sizeOut(kind, t);
          return `<button type="button" data-size="${esc(t)}" class="${st.size === t ? 'on' : ''}${no ? ' no' : ''}" aria-pressed="${st.size === t}"${no ? ' disabled title="Talla agotada"' : ''}>${esc(t)}</button>`;
        }).join('')}</div>
      </div>
      <button type="button" class="add" aria-label="${out ? 'Agotado' : st.on ? 'Quitar del pedido' : 'Agregar al pedido'}"${out ? ' disabled' : ''}>+</button>
    </article>`;
  }).join('');
  restart($('#pieces'));
  updateTotal(i);
}
$('#pieces').addEventListener('click', e => {
  const i = looksRoom.active, piece = e.target.closest('.piece'); if (!piece || piece.classList.contains('soldout')) return;
  const st = sel[i][piece.dataset.kind];
  const sz = e.target.closest('[data-size]:not([disabled])');
  if (sz) {
    st.size = st.size === sz.dataset.size ? null : sz.dataset.size; st.on = true;
    piece.classList.remove('out');
    piece.querySelectorAll('[data-size]').forEach(b => { const on = b.dataset.size === st.size; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  } else if (e.target.closest('.add')) {
    st.on = !st.on; piece.classList.toggle('out', !st.on);
    e.target.closest('.add').setAttribute('aria-label', st.on ? 'Quitar del pedido' : 'Agregar al pedido');
  } else return;
  updateTotal(i);
});
function updateTotal(i) {
  const l = LOOKS[i], s = sel[i];
  const kinds = KINDS.filter(k => s[k].on && !colorOut(k, l[k]));
  const total = kinds.reduce((n, k) => n + PRENDAS[k].price, 0);
  $('#pieceCount').textContent = `${kinds.length} ${kinds.length === 1 ? 'pieza' : 'piezas'}`;
  $('#lookTotalPrice').textContent = lookOut(l) === KINDS.length ? 'Agotado' : `S/ ${total}`;
  const missing = kinds.filter(k => !s[k].size).length;
  $('#lookNote').textContent = lookOut(l) === KINDS.length ? 'Este look está agotado por ahora. Mira los demás looks.'
    : !kinds.length ? 'Agrega al menos una prenda con el botón +.'
    : missing ? 'Elige tus tallas: las enviamos en el mensaje.' : 'Listo: tallas elegidas.';
  const lines = kinds.map(k => `• ${PRENDAS[k].label} ${color(k, l[k]).name.toLowerCase()} — talla ${s[k].size || 'por definir'} — S/ ${PRENDAS[k].price}`);
  const a = $('#waLook');
  a.href = waLink(`Hola IVORY, quiero el look «${l.name}»:\n${lines.join('\n')}\nTotal: S/ ${total}`);
  a.style.pointerEvents = kinds.length ? '' : 'none'; a.style.opacity = kinds.length ? '' : '.4';
}

/* =====================================================================
   SALAS 2 y 3 — ACCESORIOS Y PERFUMES
   ===================================================================== */
function productRoom(id, items, category) {
  const sec = $('#' + id), pan = $('.panel', sec), qty = items.map(() => 1);   // pan: el panel (puede estar dentro de la ficha)
  const room = createRoom(sec, items, {
    gapK: 1.12,
    render: p => `<figure class="card${p.agotado ? ' sold' : ''}" role="button" tabindex="-1" aria-label="${esc(p.name)}${p.agotado ? ' (agotado)' : ''}"><span class="shadow"></span>
      <img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy"><figcaption>${esc(p.name)}</figcaption>${p.agotado ? '<span class="soldtag">Agotado</span>' : !p.price ? '<span class="prontotag">Muy pronto</span>' : ''}</figure>`,
    onActive: i => show(i),
  });
  $('.p-cat', pan).textContent = category;
  $('.p-count', pan).textContent = `${items.length} piezas`;
  sheetHeroFor[id] = i => photoStory(items[i], items[i].img, category);
  const wa = $('.p-wa', pan), waText = wa.innerHTML;
  function show(i) {
    const p = items[i];
    $('.p-name', pan).textContent = p.name;
    const box = $('.p-prod', pan);
    box.innerHTML = `<div class="ph"><img src="${esc(p.img)}" alt="${esc(p.name)}"></div>
      <span class="eyebrow">IVORY · ${esc(category)} · ${esc(p.detail)}</span>
      <h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
      ${p.agotado ? '<span class="sold-lbl big">Agotado</span>'
        : !p.price ? '<span class="sold-lbl big">Muy pronto en stock</span>'
        : `<div class="stepper" role="group" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Menos">−</button><span>${qty[i]}</span><button type="button" data-q="1" aria-label="Más">+</button></div>`}`;
    restart(box);
    update(i);
  }
  function update(i) {
    const p = items[i], q = qty[i];
    if (p.agotado) {
      $('.p-price', pan).textContent = 'Agotado';
      $('.p-note', pan).textContent = 'Escríbenos y te avisamos cuando vuelva a estar disponible.';
      wa.innerHTML = 'Avisarme cuando vuelva <span class="arr"></span>';
      wa.href = waLink(`Hola IVORY, me interesa ${p.name} (${p.detail}). ¿Me avisan cuando vuelva a estar disponible?`);
      return;
    }
    if (!p.price) { // sin precio = todavía no llega: «Muy pronto en stock»
      $('.p-price', pan).textContent = 'Muy pronto';
      $('.p-note', pan).textContent = 'Llega muy pronto. Escríbenos y te avisamos apenas esté en stock.';
      wa.innerHTML = 'Avisarme cuando llegue <span class="arr"></span>';
      wa.href = waLink(`Hola IVORY, me interesa ${p.name} (${p.detail}). ¿Me avisan cuando llegue?`);
      return;
    }
    wa.innerHTML = waText;
    $('.p-price', pan).textContent = `S/ ${p.price * q}`;
    $('.p-note', pan).textContent = `${q} × S/ ${p.price}`;
    wa.href = waLink(`Hola IVORY, quiero ${q} × ${p.name} (${p.detail}) — S/ ${p.price * q}.`);
  }
  $('.p-prod', pan).addEventListener('click', e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    const i = room.active; qty[i] = Math.max(1, Math.min(9, qty[i] + +b.dataset.q));
    $('.stepper span', pan).textContent = qty[i]; update(i);
  });
}
/* =====================================================================
   SALA «ROPA» — prendas agregadas desde el panel (color + talla + cantidad)
   ===================================================================== */
(function ropaRoom() {
  const sec = $('#ropa'), pan = $('.panel', sec);   // pan: el panel (puede estar dentro de la ficha)
  const tagged = p => p.tallasAgotadas || [];
  const itemOut = p => p.agotado || p.colors.every(c => c.agotado) || (p.sizes?.length > 0 && p.sizes.every(t => tagged(p).includes(t)));
  const st = ROPA.map(p => ({ c: Math.max(0, p.colors.findIndex(c => !c.agotado)), size: null, q: 1 }));
  const cur = i => ROPA[i].colors[st[i].c];
  const room = createRoom(sec, ROPA, {
    gapK: 1.12,
    render: (p, i) => `<figure class="card${itemOut(p) ? ' sold' : ''}" role="button" tabindex="-1" aria-label="${esc(p.name)}${itemOut(p) ? ' (agotado)' : ''}"><span class="shadow"></span>
      <img src="${esc(cur(i).img)}" alt="${esc(p.name)}" loading="lazy" decoding="async"><figcaption>${esc(p.name)}</figcaption>${itemOut(p) ? '<span class="soldtag">Agotado</span>' : ''}</figure>`,
    onActive: i => show(i, true),
  });
  if (!ROPA.length) return;
  sheetHeroFor.ropa = i => photoStory(ROPA[i], cur(i).img, 'Ropa');
  $('.p-count', pan).textContent = `${ROPA.length} ${ROPA.length === 1 ? 'prenda' : 'prendas'}`;
  const wa = $('.p-wa', pan), waText = wa.innerHTML, box = $('.p-prod', pan);

  function show(i, animate) {
    const p = ROPA[i], s = st[i], c = cur(i), out = itemOut(p);
    $('.p-name', pan).textContent = p.name;
    box.innerHTML = `<div class="ph"><img src="${esc(c.img)}" alt="${esc(p.name)} ${esc(c.name)}"></div>
      <span class="eyebrow">IVORY · Ropa${p.detail ? ' · ' + esc(p.detail) : ''}</span>
      <h3>${esc(p.name)}</h3>
      ${p.price ? `<div class="pp">S/ ${p.price}</div>` : ''}
      ${p.desc ? `<p>${esc(p.desc)}</p>` : ''}
      ${out ? '<span class="sold-lbl big">Agotado</span>' : `
      ${p.colors.length > 1 ? `<div class="opt"><span class="opt-l">Color: <b>${esc(c.name)}</b></span><div class="swatches" role="group" aria-label="Color">${
        p.colors.map((k, n) => `<button type="button" data-c="${n}" class="${n === s.c ? 'on' : ''}${k.agotado ? ' no' : ''}" aria-pressed="${n === s.c}" aria-label="${esc(k.name)}${k.agotado ? ' (agotado)' : ''}" title="${esc(k.name)}${k.agotado ? ' · agotado' : ''}"${k.agotado ? ' disabled' : ''}><img src="${esc(k.img)}" alt=""></button>`).join('')}</div></div>`
        : `<div class="opt"><span class="opt-l">Color: <b>${esc(c.name)}</b></span></div>`}
      ${p.sizes?.length ? `<div class="opt"><span class="opt-l">Talla</span><div class="sizes" role="group" aria-label="Talla">${
        p.sizes.map(t => { const no = tagged(p).includes(t);
          return `<button type="button" data-size="${esc(t)}" class="${s.size === t ? 'on' : ''}${no ? ' no' : ''}" aria-pressed="${s.size === t}"${no ? ' disabled title="Talla agotada"' : ''}>${esc(t)}</button>`; }).join('')}</div></div>` : ''}
      <div class="opt"><span class="opt-l">Cantidad</span><div class="stepper" role="group" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Menos">−</button><span>${s.q}</span><button type="button" data-q="1" aria-label="Más">+</button></div></div>`}`;
    if (animate) restart(box);
    update(i);
  }
  function update(i) {
    const p = ROPA[i], s = st[i], c = cur(i);
    if (itemOut(p)) {
      $('.p-price', pan).textContent = 'Agotado';
      $('.p-note', pan).textContent = 'Escríbenos y te avisamos cuando vuelva a estar disponible.';
      wa.innerHTML = 'Avisarme cuando vuelva <span class="arr"></span>';
      wa.href = waLink(`Hola IVORY, me interesa ${p.name}. ¿Me avisan cuando vuelva a estar disponible?`);
      return;
    }
    wa.innerHTML = waText;
    const needSize = p.sizes?.length && !s.size;
    $('.p-price', pan).textContent = p.price ? `S/ ${p.price * s.q}` : 'Consultar';
    $('.p-note', pan).textContent = needSize ? 'Elige tu talla: la enviamos en el mensaje.'
      : p.price ? `${s.q} × S/ ${p.price}` : 'Te confirmamos precio y disponibilidad por WhatsApp.';
    const det = [`color ${c.name.toLowerCase()}`, p.sizes?.length ? `talla ${s.size || 'por definir'}` : ''].filter(Boolean).join(' — ');
    wa.href = waLink(p.price
      ? `Hola IVORY, quiero ${s.q} × ${p.name} (${det}) — S/ ${p.price * s.q}.`
      : `Hola IVORY, me interesa ${s.q} × ${p.name} (${det}). ¿Precio y disponibilidad?`);
  }
  box.addEventListener('click', e => {
    const i = room.active, s = st[i], p = ROPA[i];
    const cb = e.target.closest('[data-c]:not([disabled])'), sb = e.target.closest('[data-size]:not([disabled])'), qb = e.target.closest('[data-q]');
    if (cb) {
      s.c = +cb.dataset.c;
      const img = sec.querySelectorAll('.track .card img')[i]; if (img) img.src = cur(i).img;
    } else if (sb) s.size = s.size === sb.dataset.size ? null : sb.dataset.size;
    else if (qb) s.q = Math.max(1, Math.min(9, s.q + +qb.dataset.q));
    else return;
    show(i, false);
    box.querySelector(cb ? `[data-c="${s.c}"]` : sb ? `[data-size="${CSS.escape(sb.dataset.size)}"]` : `[data-q="${qb.dataset.q}"]`)?.focus();
  });
})();

productRoom('accesorios', ACCESORIOS, 'Accesorios');
productRoom('perfumes', PERFUMES, 'Perfumes');

/* =====================================================================
   PRECIOS, ENLACES Y BUCLE
   ===================================================================== */
$('#groups').innerHTML = PACKS.map(pk => {
  const P = PRENDAS[pk.prenda], out = P.agotado || allSizesOut(pk.prenda) || P.colors.every(c => colorOut(pk.prenda, c.id));
  const sizes = P.sizes.filter(t => !sizeOut(pk.prenda, t));
  return `<div class="group${out ? ' sold' : ''}"><h3>${esc(P.label)}<small>${out ? 'Agotado por ahora' : `Tallas ${sizes.map(esc).join(' · ')}`}</small></h3><div class="tiers">${
  pk.tiers.map(k => {
    const unit = pk.unit[k.n === 1 ? 0 : 1];
    return `<article class="tier${k.best ? ' best' : ''}">${out ? '<span class="tag">Agotado</span>' : k.tag ? `<span class="tag">${esc(k.tag)}</span>` : ''}
      <span class="qty">${k.n} ${esc(unit)}</span>
      <span class="amt"><small>S/</small>${k.total}</span>
      <span class="each">${k.n === 1 ? 'Precio regular' : `S/ ${(k.total / k.n).toFixed(2)} cada uno · combina colores`}</span>
      ${out ? '<span class="btn ghost is-off">Agotado</span>'
        : `<a class="btn${k.best ? '' : ' ghost'}" target="_blank" rel="noopener" href="${waLink(`Hola IVORY, quiero ${k.n} ${unit} ${pk.name} (S/ ${k.total}).\nColor(es): \nTalla(s): `)}">Pedir por WhatsApp <span class="arr"></span></a>`}
    </article>`;
  }).join('')}</div></div>`;
}).join('');

// Aviso de vista previa (solo lo ve el administrador en su navegador)
if (preview) {
  const bar = document.createElement('div');
  bar.className = 'preview-bar';
  bar.innerHTML = 'Vista previa con cambios del panel admin (solo en este navegador). <a href="admin.html">Volver al panel</a>';
  document.body.appendChild(bar);
}
const waGeneral = waLink('Hola IVORY, quiero hacer un pedido del catálogo. ¿Me ayudan?');
['#waTop', '#waFaq', '#waFoot', '#waMenu'].forEach(id => { const el = $(id); if (el) el.href = waGeneral; });

addEventListener('keydown', e => { if (!e.target.closest('input,textarea,summary')) rooms.forEach(r => r.key(e)); });
(function loop() { rooms.forEach(r => r.frame()); requestAnimationFrame(loop); })();
