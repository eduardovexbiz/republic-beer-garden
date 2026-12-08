
  /* =====================================================================
     1. BIENVENIDA y elección de mesa
     ===================================================================== */
  const LOGO = '{{asset:logo-republic-beer-garden.png}}';
  const horaCierre = () => { const h = +CONFIG.legal.horario.cierra.slice(0, 2); return ((h % 12) || 12) + ' ' + (h < 12 ? 'am' : 'pm'); };

  VISTAS.inicio = {
    pintar() {
      const t = CONFIG.tasa;
      return '<div class="vista bienvenida"><div class="bv-foto" aria-hidden="true">' + foto('hero', 'hero', '', 'bv-img') + '</div>' +
        '<header class="bv-cab"><img src="' + LOGO + '" alt="Republic Beer Garden" width="59" height="56">' +
        '<p class="abierto"><span class="punto-listo" aria-hidden="true"></span>Abierto hasta las ' + horaCierre() + '</p></header>' +
        '<section class="bv-mesa" aria-labelledby="bv-t"><p class="bv-pre">Estás en la</p>' +
        '<h1 id="bv-t" class="display bv-h1" data-foco><span class="bv-mesa-t">Mesa</span><span class="bv-mesa-n">' + store.table + '</span></h1></section>' +
        '<p class="bv-lema">Pide y paga desde aquí. Te lo llevamos a la mesa, sin subir a la barra.</p>' +
        '<div class="bv-pie">' +
        '<p class="bv-tasa">Precios en bolívares, con su referencia en dólares.<br><span>' + etiquetaTasa() + ': Bs ' + num(t.bs) + ' por US$ 1</span></p>' +
        '<button class="btn btn-principal" type="button" data-a="carta">Ver la carta</button>' +
        '<button class="enlace bv-cambiar" type="button" data-a="cambiar-mesa">¿No es tu mesa? Cámbiala</button></div></div>';
    },
    montar() {
      app.onclick = e => {
        const b = e.target.closest('[data-a]'); if (!b) return;
        if (b.dataset.a === 'carta') ir('carta');
        if (b.dataset.a === 'cambiar-mesa') ir('mesa');
      };
    }
  };

  /* Elegir o cambiar la mesa. Si ya había una, se puede volver sin cambiar nada; el pedido en curso se mantiene. */
  let mesaBorrador = '';     // lo escrito y no confirmado, por si la persona sale y vuelve
  VISTAS.mesa = {
    pintar() {
      const cambio = store.table != null, mal = mesaRechazada;
      const activos = (typeof pedidosActivos === 'function') ? pedidosActivos() : [];
      const notas = [];
      if (cambio && store.cart.length) notas.push('Tu pedido sin pagar se mantiene.');
      activos.forEach(p => notas.push('El pedido ' + p.order.id + ' ya va a la mesa ' + p.order.table + '. Si te cambiaste de mesa, avísale a tu mesonero.'));
      const valor = mesaBorrador || (cambio ? String(store.table) : '');
      return '<div class="vista pedir-mesa">' +
        (cambio ? '<button type="button" class="volver pm-volver" data-a="volver">' + ic('atras') + 'Volver sin cambiar</button>'
          : '<header class="bv-cab"><img src="' + LOGO + '" alt="Republic Beer Garden" width="59" height="56"></header>') +
        '<h1 class="display pm-h1' + (cambio ? ' pm-h1-cambio' : '') + '" data-foco>¿En qué mesa estás?</h1>' +
        '<form class="pm-form" novalidate>' +
        '<label class="campo-etq" for="mesa-n">Número de mesa</label>' +
        '<input id="mesa-n" class="campo" name="mesa" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="2" enterkeyhint="go" aria-describedby="mesa-ayuda mesa-err" value="' + esc(valor) + '"' + (mal !== null ? ' aria-invalid="true"' : '') + '>' +
        '<p id="mesa-ayuda" class="campo-ayuda">Está en el código QR de tu mesa. Del 1 al ' + CONFIG.tables + '.</p>' +
        '<p id="mesa-err" class="campo-error" role="alert">' + (mal !== null ? 'No encontramos la mesa "' + esc(mal) + '". Escribe un número del 1 al ' + CONFIG.tables + '.' : '') + '</p>' +
        (notas.length ? '<div class="pm-notas">' + notas.map(n => '<p>' + esc(n) + '</p>').join('') + '</div>' : '') +
        '<button class="btn btn-principal" type="submit">' + (cambio ? 'Cambiar de mesa' : 'Ver la carta') + '</button></form></div>';
    },
    montar() {
      const f = $('.pm-form', app), inp = $('#mesa-n'), err = $('#mesa-err');
      const salirDeMesa = () => {
        mesaBorrador = '';
        if (vistaPrevia && vistaPrevia !== 'mesa') volverHistorial();   // regresa a la pantalla desde la que vino
        else ir('carta', { reemplazar: true });            // llegó sin mesa: el botón dice "Ver la carta"
      };
      app.onclick = e => { const b = e.target.closest('[data-a="volver"]'); if (b) salirDeMesa(); };
      f.addEventListener('submit', e => {
        e.preventDefault();
        const v = inp.value.trim().replace(/^0+(?=\d)/, '');
        if (!mesaValida(v)) {
          err.textContent = 'Escribe un número de mesa del 1 al ' + CONFIG.tables + '.';
          inp.setAttribute('aria-invalid', 'true'); inp.focus(); return;
        }
        const antes = store.table;
        mesaRechazada = null;
        if (antes !== +v) {
          fijarMesa(+v);
          edadConfirmada = false;   // "no te lo volvemos a preguntar en esta mesa": otra mesa, otra confirmación
          if (antes != null) aviso('Ahora estás en la mesa ' + v + '.');
        }
        salirDeMesa();
      });
      inp.addEventListener('input', () => {
        inp.value = inp.value.replace(/\D/g, '');
        mesaBorrador = inp.value; err.textContent = ''; inp.removeAttribute('aria-invalid');
      });
    }
  };
