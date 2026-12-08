  /* ---- Utilidades de interfaz compartidas ---- */
  function clock(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }
  function hhmm(t) {
    const d = new Date(t), h = d.getHours();
    return ((h % 12) || 12) + ':' + pad(d.getMinutes()) + ' ' + (h < 12 ? 'am' : 'pm');
  }
  /* Vista que se vuelve a dibujar solo si su pestaña está abierta; si no, queda pendiente */
  function lazyView(panelId, chapterId, render) {
    const panel = document.getElementById(panelId);
    const run = () => { if (!panel.hidden) render(); };
    document.addEventListener('chapter', e => { if (e.detail === chapterId) render(); });
    return run;
  }
  /* Símbolos de la carta (trazo a tiza) */
  const SYMBOLS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<symbol id="i-star" viewBox="0 0 24 24"><path d="M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z"/></symbol>' +
    '<symbol id="i-combo" viewBox="0 0 24 24"><path d="M3 15h18M5 15c0-4 3-6 7-6s7 2 7 6M8 18h8M12 6V4"/></symbol>' +
    '<symbol id="i-flame" viewBox="0 0 24 24"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 0-6 1-9z"/></symbol>' +
    '<symbol id="i-club" viewBox="0 0 24 24"><path d="M3 17h18M4 13h16M5 9h14M6 5h12"/></symbol>' +
    '<symbol id="i-ship" viewBox="0 0 24 24"><path d="M3 14h18l-2 5H5zM12 14V5M12 5l6 5h-6"/></symbol>' +
    '<symbol id="i-burger" viewBox="0 0 24 24"><path d="M4 11c0-4 3.6-6 8-6s8 2 8 6zM3 14h18M5 17h14c0 1.7-1.3 2.5-3 2.5H8c-1.700 0-3-.8-3-2.500z"/></symbol>' +
    '<symbol id="i-fries" viewBox="0 0 24 24"><path d="M6 10l1.500 10h9L18 10zM8 10V4M11 10V3M14 10V4M17 10V5"/></symbol>' +
    '<symbol id="i-salad" viewBox="0 0 24 24"><path d="M3 12h18c0 4.500-3.500 7-9 7s-9-2.500-9-7zM8 12c0-3 1.500-5 4-6M13 12c0-2.500 2-4 5-4"/></symbol>' +
    '<symbol id="i-pizza" viewBox="0 0 24 24"><path d="M12 21L4 6c5-3 11-3 16 0zM9 9.500h.1M14 11h.1M11.500 14.500h.1"/></symbol>' +
    '<symbol id="i-mug" viewBox="0 0 24 24"><path d="M5 8h10v11H5zM15 10h3a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-3M5 8c0-2 1.500-3 3-3 1 0 1.500.5 2 .5s1-.5 2-.5c1.500 0 3 1 3 3"/></symbol>' +
    '<symbol id="i-glass" viewBox="0 0 24 24"><path d="M6 5h12l-1.500 14h-9zM7 10h10"/></symbol>' +
    '<symbol id="i-wine" viewBox="0 0 24 24"><path d="M8 3h8c0 5-1 8-4 8s-4-3-4-8zM12 11v8M8.500 20h7"/></symbol>' +
    '</defs></svg>';
  const icon = (id, cls) => '<svg class="ic ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + id + '"/></svg>';
  document.body.insertAdjacentHTML('afterbegin', SYMBOLS);

