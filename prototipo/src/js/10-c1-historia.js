  /* ---- Capítulo 1: la noche ---- */
  const story = $('#story');
  const beats = $$('.beat', story);
  const scene = $('#scene');
  const clockEl = $('#clock'), clkH = $('#clk-h'), clkM = $('#clk-m'), clkAp = $('#clk-ap');
  const route1 = $('#route1'), route2 = $('#route2'), dot = $('#dot');

  const TIME  = { 1: 58, 2: 60, 3: 61, 4: 61 };      // minutos desde las 11:00 pm
  const LEVEL = { 1: 0.9, 2: 0.5, 3: 0.05, 4: 0.9 }; // nivel de las cervezas en la mesa
  const ALT = {
    1: 'Ilustración a tiza: una mesa llena de gente, con los vasos servidos, en el piso de abajo. La barra está en el piso de arriba.',
    2: 'Ilustración a tiza: pasada la medianoche, la gente empieza a subir por la escalera hacia la barra de arriba. Los vasos de la mesa van por la mitad.',
    3: 'Ilustración a tiza: la barra de arriba está llena de gente, los vasos de la mesa están vacíos y el pedido se queda a mitad de la escalera.',
    4: 'Ilustración a tiza: con un código QR sobre la mesa, el pedido viaja directo a la barra y los vasos de la mesa se vuelven a llenar.'
  };

  const pad = n => String(n).padStart(2, '0');
  const plen = p => { try { return p.getTotalLength() || 0; } catch (_) { return 0; } };

  /* Reloj: avanza minuto a minuto hacia la hora de cada escena */
  let clockT = 58, clockTimer = 0;
  function renderClock() {
    const pm = clockT < 60;
    const h = pm ? '11' : '12';
    const m = pad(pm ? clockT : clockT - 60);
    const ap = pm ? 'pm' : 'am';
    clkH.textContent = h; clkM.textContent = m; clkAp.textContent = ap;
    clockEl.setAttribute('aria-label', 'Reloj: ' + h + ':' + m + ' ' + ap);
  }
  function setClock(target, fast) {
    clearInterval(clockTimer);
    if (fast || clockT === target) { clockT = target; renderClock(); return; }
    const dir = target > clockT ? 1 : -1;
    clockTimer = setInterval(() => {
      clockT += dir;
      renderClock();
      if (clockT === target) clearInterval(clockTimer);
    }, 240);
  }

  /* Punto de luz: el "pedido" que viaja por el camino */
  let raf = 0, token = 0, timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  function place(path, len, f) {
    try {
      const p = path.getPointAtLength(len * f);
      dot.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')');
    } catch (_) { /* sin geometría disponible */ }
  }
  const ease = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  function run(path, len, from, to, ms, done) {
    const my = token, t0 = performance.now();
    const step = now => {
      if (my !== token) return;
      const k = Math.min(1, (now - t0) / ms);
      place(path, len, from + (to - from) * ease(k));
      if (k < 1) raf = requestAnimationFrame(step);
      else if (done) done();
    };
    raf = requestAnimationFrame(step);
  }
  function hideDot() { dot.style.transition = 'none'; dot.style.opacity = '0'; }
  function fadeDot(s) { dot.style.transition = 'opacity ' + s + 's ease'; dot.style.opacity = '0'; }

  let cur = 0;
  function setBeat(n, instant) {
    if (n === cur && !instant) return;
    cur = n;
    timers.forEach(clearTimeout); timers = [];
    cancelAnimationFrame(raf); token++;
    const fast = !!instant || reduceMQ.matches;

    story.dataset.beat = String(n);
    beats.forEach(b => b.classList.toggle('on', Number(b.dataset.beat) === n));
    $$('[data-in]', scene).forEach(el => el.classList.toggle('on', el.dataset.in.split(' ').indexOf(String(n)) > -1));
    scene.setAttribute('aria-label', ALT[n]);
    setClock(TIME[n], fast);

    if (n === 4 && !fast) later(() => scene.style.setProperty('--lvl', LEVEL[4]), 1900);
    else scene.style.setProperty('--lvl', LEVEL[n]);

    route2.classList.toggle('on', n === 4);
    hideDot();

    if (n === 3) {
      const L = plen(route1);
      if (!L) return;
      if (fast) { place(route1, L, 0.42); dot.style.opacity = '0.35'; return; }
      later(() => {
        place(route1, L, 0); dot.style.opacity = '1';
        run(route1, L, 0, 0.42, 2400, () => fadeDot(1.6));
      }, 700);
    } else if (n === 4) {
      const L = plen(route2);
      if (!L || fast) return;
      later(() => {
        place(route2, L, 0); dot.style.opacity = '1';
        run(route2, L, 0, 1, 1200, () => fadeDot(0.5));
      }, 450);
    }
  }

  /* Qué escena corresponde al punto de lectura de la pantalla */
  let io = null;
  const wide = matchMedia('(min-width:900px)');
  function observe() {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    const seen = new Set();
    io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const n = Number(e.target.dataset.beat);
        if (e.isIntersecting) seen.add(n); else seen.delete(n);
      });
      if (seen.size) setBeat(Math.max.apply(null, Array.from(seen)));
    }, { rootMargin: wide.matches ? '-45% 0px -45% 0px' : '-60% 0px -28% 0px' });
    beats.forEach(b => io.observe(b));
  }
  if (wide.addEventListener) wide.addEventListener('change', observe);

  function prepStory() {
    const L2 = plen(route2) || 300;
    route2.style.setProperty('--len', String(L2));
    observe();
    setBeat(cur || 1, true);
  }
  document.addEventListener('chapter', e => { if (e.detail === 'c1') prepStory(); });

