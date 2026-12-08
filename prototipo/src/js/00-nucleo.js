  'use strict';
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---- Configuración editable ---- */
  const CONFIG = {
    // Números de WhatsApp en formato internacional, solo dígitos. Pendientes: los entrega el equipo.
    whatsappNumber: '',   // reservas de mesa del local
    whatsappMessage: 'Hola, quiero reservar una mesa en Republic Beer Garden.',
    contactNumber: '',    // contacto del equipo para esta propuesta
    contactMessage: 'Hola, vi la propuesta de Pide desde tu mesa y quiero conversar.',
    rate: 981,            // tasa del día: bolívares por US$1 (editable dentro de la demo)
    tables: 30            // mesas del demo (aproximado, datos ilustrativos)
  };

  /* ---- Aviso breve ---- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* ---- Altura de la cabecera (para el escenario fijo) ---- */
  const hdr = $('#top');
  const setHdr = () => document.documentElement.style.setProperty('--hdr', hdr.offsetHeight + 'px');
  setHdr();
  if ('ResizeObserver' in window) new ResizeObserver(setHdr).observe(hdr);
  else addEventListener('resize', setHdr);

  /* ---- Botones de WhatsApp ---- */
  function bindWa(el, number, message, missing) {
    const n = String(number).replace(/\D/g, '');
    if (n) {
      el.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent(message);
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    } else {
      el.addEventListener('click', e => { e.preventDefault(); toast(missing); });
    }
  }
  bindWa($('#wa'), CONFIG.whatsappNumber, CONFIG.whatsappMessage, 'El número de WhatsApp del local está por confirmar.');

  /* ---- Pestañas ---- */
  const tabs = $$('[role="tab"]');
  const panels = $$('[role="tabpanel"]');
  const isReady = t => t && t.getAttribute('aria-disabled') !== 'true';

  function select(id, opts) {
    const o = Object.assign({ focus: false }, opts);
    const tab = document.getElementById('tab-' + id);
    if (!isReady(tab)) return false;
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(p => { p.hidden = p.id !== 'panel-' + id; });
    if (o.focus) tab.focus({ preventScroll: true });
    tab.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduceMQ.matches ? 'auto' : 'smooth' });
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#' + id); } catch (_) { /* sin historial en este contexto */ }
    document.dispatchEvent(new CustomEvent('chapter', { detail: id }));
    return true;
  }

  tabs.forEach(t => t.addEventListener('click', () => {
    if (!isReady(t)) { toast('Este capítulo llega en el siguiente paso.'); return; }
    select(t.id.slice(4));
  }));

  $('.tabs').addEventListener('keydown', e => {
    const ready = tabs.filter(isReady);
    const i = ready.indexOf(document.activeElement);
    if (i < 0) return;
    let next = null;
    if (e.key === 'ArrowRight') next = ready[(i + 1) % ready.length];
    else if (e.key === 'ArrowLeft') next = ready[(i - 1 + ready.length) % ready.length];
    else if (e.key === 'Home') next = ready[0];
    else if (e.key === 'End') next = ready[ready.length - 1];
    if (next) { e.preventDefault(); select(next.id.slice(4), { focus: true }); }
  });

  $$('[data-goto]').forEach(b => {
    if (!isReady(document.getElementById('tab-' + b.dataset.goto))) { b.hidden = true; return; }
    b.addEventListener('click', () => select(b.dataset.goto));
  });

