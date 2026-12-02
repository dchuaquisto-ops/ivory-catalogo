/* =====================================================================
   INTRO — secuencia de imagen controlada por el scroll (portada de IVORY)
   La foto empieza muy cerca, se aleja hasta mostrar el logo, se tiñe de
   tono cálido, se oscurece y aparece «Más que ropa, una emoción».
   ===================================================================== */
(() => {
  const seq = document.getElementById('intro');
  const canvas = document.getElementById('seqCanvas');
  const ctx = canvas.getContext('2d');
  const stage = seq.querySelector('.seq-stage');
  const lIntro = document.getElementById('lIntro');
  const lPhrase = document.getElementById('lPhrase');
  const lFinal = document.getElementById('lFinal');
  const bar = document.getElementById('seqProgress');
  const chapters = [...seq.querySelectorAll('.chapters li')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const win = (p, a, b, c, d) => p <= a || p >= d ? 0 : p < b ? (p - a) / (b - a) : p <= c ? 1 : 1 - (p - c) / (d - c);

  const img = new Image();
  img.src = 'img/hero.jpg';
  let bg = '#1d1d1d', ready = false, target = 0, current = 0, lastDrawn = -1;

  img.onload = () => {
    try {   // color de fondo = promedio del borde superior de la foto
      const s = document.createElement('canvas'); s.width = s.height = 8;
      const g = s.getContext('2d'); g.drawImage(img, 0, 0, img.width, 20, 0, 0, 8, 8);
      const d = g.getImageData(0, 0, 8, 8).data; let r = 0, gg = 0, b = 0;
      for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
      const n = d.length / 4; bg = `rgb(${r / n | 0},${gg / n | 0},${b / n | 0})`;
    } catch (e) { /* abierto como archivo: se usa el color por defecto */ }
    stage.style.background = bg;
    ready = true; resize();
  };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    lastDrawn = -1;
  }

  function draw(p) {
    if (!ready) return;
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight;
    if (!cw || !ch || !iw || !ih || !Number.isFinite(p)) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);

    // acercamiento inicial (rostro) → la foto completa con el logo
    const z = ease(clamp(p / 0.5));
    const fit = Math.min(cw / iw, ch / ih) * (cw > ch ? 0.98 : 1);
    const start = Math.max(cw / iw, ch / ih) * 2.1;
    const sc = lerp(start, fit, z) * (1 - 0.05 * ease(clamp((p - 0.55) / 0.45)));
    const fx = lerp(0.6 * iw, 0.5 * iw, z), fy = lerp(0.14 * ih, 0.5 * ih, z);
    const dw = iw * sc, dh = ih * sc;
    let dx = cw / 2 - fx * sc, dy = ch / 2 - fy * sc;
    dx = dw >= cw ? clamp(dx, cw - dw, 0) : (cw - dw) / 2;
    dy = dh >= ch ? clamp(dy, ch - dh, 0) : (ch - dh) / 2;
    const dark = ease(clamp((p - 0.66) / 0.18));
    if (dark > 0) ctx.filter = `blur(${(14 * dark * (canvas.width / canvas.clientWidth)).toFixed(1)}px)`;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.filter = 'none';

    // bordes fundidos con el fondo cuando la foto ya no cubre la pantalla
    const f = Math.min(dw, dh) * 0.14;
    const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, bg); gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr; ctx.fillRect(rx, ry, rw, rh);
    };
    if (dx > 0) { edge(dx, 0, dx + f, 0, dx - 1, 0, f + 1, ch); edge(dx + dw, 0, dx + dw - f, 0, dx + dw - f, 0, f + 1, ch); }
    if (dy > 0) { edge(0, dy, 0, dy + f, 0, dy - 1, cw, f + 1); edge(0, dy + dh, 0, dy + dh - f, 0, dy + dh - f, cw, f + 1); }

    // tono cálido, viñeta y oscurecido final
    const warm = ease(clamp((p - 0.3) / 0.4));
    if (warm > 0) {
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = `rgba(184,135,63,${0.42 * warm})`; ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'source-over';
    }
    const vg = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    vg.addColorStop(0, 'rgba(10,6,5,0)'); vg.addColorStop(1, 'rgba(10,6,5,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, cw, ch);
    if (dark > 0) { ctx.fillStyle = `rgba(20,13,11,${0.8 * dark})`; ctx.fillRect(0, 0, cw, ch); }
    const bt = ctx.createLinearGradient(0, ch * 0.45, 0, ch);
    bt.addColorStop(0, 'rgba(10,6,5,0)'); bt.addColorStop(.7, `rgba(10,6,5,${0.75 * (1 - z)})`); bt.addColorStop(1, `rgba(10,6,5,${0.95 * (1 - z)})`);
    ctx.fillStyle = bt; ctx.fillRect(0, 0, cw, ch);
  }

  const setLayer = (el, o, y = 0) => { el.style.opacity = o.toFixed(3); el.style.transform = `translateY(${((1 - o) * y).toFixed(1)}px)`; };
  function readScroll() {
    const r = seq.getBoundingClientRect(), span = r.height - innerHeight;
    target = span > 0 ? clamp(-r.top / span) : 0;
  }
  function tick() {
    const r = seq.getBoundingClientRect();
    if (r.bottom > -50) {               // solo trabaja mientras la intro está a la vista
      current = reduce ? target : current + (target - current) * 0.12;
      if (Math.abs(target - current) < 0.0004) current = target;
      const p = current;
      if (p !== lastDrawn) {
        lastDrawn = p;
        draw(p);
        setLayer(lIntro, win(p, -1, 0, 0.05, 0.13), 30);
        setLayer(lPhrase, win(p, 0.16, 0.22, 0.31, 0.38), 40);
        const fo = win(p, 0.74, 0.84, 2, 3);
        setLayer(lFinal, fo, 50);
        lFinal.classList.toggle('on', fo > 0.5);
        bar.style.width = (p * 100).toFixed(2) + '%';
        let active = 0; chapters.forEach((c, i) => { if (p >= +c.dataset.at) active = i; });
        chapters.forEach((c, i) => c.classList.toggle('on', i === active));
      }
    }
    requestAnimationFrame(tick);
  }
  // Puerta: «Explorar colección» es la única forma de entrar al catálogo
  const enterBtn = document.getElementById('enter');
  const instant = y => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y); document.documentElement.style.scrollBehavior = ''; };
  enterBtn.addEventListener('click', () => {
    document.body.classList.remove('gated');
    instant(0);
    dispatchEvent(new Event('resize'));
  });
  document.getElementById('replay').addEventListener('click', () => {
    document.body.classList.add('gated');
    instant(0); target = current = 0; lastDrawn = -1;
    dispatchEvent(new Event('resize'));
  });
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);

  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', () => { readScroll(); resize(); });
  readScroll(); current = target; resize(); requestAnimationFrame(tick);
})();
