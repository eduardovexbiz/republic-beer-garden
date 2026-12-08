  /* =====================================================================
     CAPÍTULOS 6 Y 7 · PROPUESTA Y QUIÉNES SOMOS
     ===================================================================== */
  $$('[data-wa="contact"]').forEach(a => bindWa(a, CONFIG.contactNumber, CONFIG.contactMessage, 'El número de contacto está por confirmar.'));

  /* Pequeñas animaciones de entrada: se repiten cada vez que se abre la pestaña */
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }
  document.addEventListener('chapter', e => {
    if (e.detail === 'c6') replay($('#tl'), 'on');
    if (e.detail === 'c7') replay($('#us-fig'), 'run');
  });


  /* ---- Arranque ---- */
  const h = location.hash.slice(1);
  select(isReady(document.getElementById('tab-' + h)) ? h : 'c1');
