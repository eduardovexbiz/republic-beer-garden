<script>
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---- Configuración de la app. Todo valor de ejemplo está marcado y espera al local. ---- */
  const CONFIG = {
    rate: 981,                  // lo lee la lógica compartida (store.rate); se fija desde tasa.bs
    tables: 30,                 // mesas del local
    tasa: { bs: 981, fecha: '2026-11-10', fuente: 'BCV' },   // LEGAL: confirmar con el local (tasa y fecha del día; no editable por el cliente)
    legal: {
      ivaIncluido: true,        // LEGAL: confirmar con el local
      servicio: 0.10,           // LEGAL: confirmar con el local (0 oculta la línea de servicio)
      igtf: false,              // LEGAL: confirmar con el local (3 % sobre pagos en divisa)
      horario: { cierra: '04:00' },   // LEGAL: confirmar con el local
      rif: '[RIF DEL LOCAL]'    // LEGAL: confirmar con el local
    },
    ciudad: 'Puerto Ordaz, Bolívar',
    pagoMovil: { banco: '[BANCO DEL LOCAL]', telefono: '[TELÉFONO DEL LOCAL]', rif: '[RIF DEL LOCAL]' }   // LEGAL: confirmar con el local
  };
  CONFIG.rate = CONFIG.tasa.bs;
  if (new URLSearchParams(location.search).get('igtf') === '1') CONFIG.legal.igtf = true;   // solo para previsualizar el IGTF en la demo
