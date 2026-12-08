
  /* =====================================================================
     ARRANQUE
     ===================================================================== */
  // Pruebas: ?agotado=id1,id2 marca productos agotados; ?dia=0..6 cambia el día de la promo.
  (new URLSearchParams(location.search).get('agotado') || '').split(',').filter(id => ITEM[id]).forEach(id => store.soldOut.add(id));
  store.table = leerMesa();
  // Demo: un producto se agota mientras está en el pedido (lo usa el botón oculto de demo y las pruebas).
  document.addEventListener('demo:agotar', e => { store.soldOut.add(e.detail); emit('soldout'); });
  onChange(w => {
    if (w !== 'soldout') return;
    if (vistaActual === 'pedido') repintarPedido();
    if (vistaActual === 'carta') actualizarDisponibilidad();
  });
  /* Repinta en su lugar las filas de la carta (sin cerrar una hoja abierta ni perder el scroll) */
  function actualizarDisponibilidad() {
    const f = document.activeElement, clave = f && app.contains(f) && f.dataset ? { a: f.dataset.a, id: f.dataset.id } : null;
    $$('.prod[data-id]', app).forEach(a => { const nuevo = document.createElement('div'); nuevo.innerHTML = filaCarta(ITEM[a.dataset.id]); a.replaceWith(nuevo.firstChild); });
    const pr = $('.promo[data-id]', app); if (pr) $('.promo-pie', pr).innerHTML = pieDePromo(ITEM[pr.dataset.id]);
    if (estadoCarta.buscando) filtrar(estadoCarta.q);
    if (clave && clave.id) { const b = $('[data-a="' + clave.a + '"][data-id="' + CSS.escape(clave.id) + '"]', app) || $('.prod[data-id="' + CSS.escape(clave.id) + '"] button', app); if (b) b.focus(); }
  }
  // La promo del día se recalcula si cambia el día en Caracas con la carta abierta.
  let diaVisto = diaCaracas();
  setInterval(() => { if (diaCaracas() !== diaVisto) { diaVisto = diaCaracas(); if (vistaActual === 'carta') mostrar(); } }, 60000);
  if (!location.hash || !VISTAS[location.hash.slice(1)]) history.replaceState(null, '', location.pathname + location.search + '#inicio');
  mostrar();
})();
</script>
</body>
</html>
