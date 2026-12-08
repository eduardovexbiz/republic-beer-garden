#!/usr/bin/env bash
# tools/capturas-final.sh · Capturas a 390 px de los estados de la iteración final (tools/capturas/F6/).
set -e
cd "$(dirname "$0")/.."
U="file:///$(pwd | sed 's#^/\([a-z]\)/#\U\1:/#; s# #%20#g')/dist/app/index.html?mesa=12&dia=2"
D=tools/capturas/F6
mkdir -p "$D"
P='const w=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);
const base=async()=>{q("[data-a=agregar][data-id=hamburguesas-bacon-burger]").click();q(".prod[data-id=cerveza-polarcita] .p-abrir").click();await w(250);q("#nota-t").value="con vasos para 4";q("#nota-t").dispatchEvent(new Event("input"));q("#hoja-ok").click();await w(250);q("[data-a=edad-si]").click();await w(300);q("[data-a=ver-pedido]").click();await w(300);};
const pagarEnMesa=async()=>{q("[data-a=pagar]").click();await w(300);q("input[value=debito]").click();q("#pg-pagar").click();await w(2000);};'
cap() { node tools/captura.mjs "$U#$1" "$D/$2.png" --js "$P $3" --wait 350 | grep -v "^Captura" || true; echo "  $2"; }

cap inicio mesa-cambio "q('[data-a=cambiar-mesa]').click();await w(300);"
cap carta pedido-editar "await base();q('.lp:nth-child(2) [data-a=editar]').click();await w(350);"
cap carta pago-movil "await base();q('[data-a=pagar]').click();await w(300);q('#pg-pagar').click();await w(350);"
cap carta pago-factura "await base();q('[data-a=pagar]').click();await w(300);q('.rif summary').click();await w(200);q('#rif').value='J-12345678-9';q('#rif').dispatchEvent(new Event('input'));q('#pg-pagar').click();await w(300);"
cap carta pago-procesando "await base();q('[data-a=pagar]').click();await w(300);q('input[value=debito]').click();q('#pg-pagar').click();await w(300);"
cap carta cancelar-confirmacion "await base();await pagarEnMesa();q('[data-a=cancelar-pedido]').click();await w(350);"
cap carta pedido-cancelado "await base();await pagarEnMesa();q('[data-a=cancelar-pedido]').click();await w(300);q('[data-a=conf-si]').click();await w(400);"
cap carta seguimiento-varios "await base();await pagarEnMesa();q('[data-a=demo-avanzar]').click();q('[data-a=ronda]').click();await w(350);await pagarEnMesa();"
cap carta carta-pedido-activo "await base();await pagarEnMesa();q('.volver[data-a=volver]').click();await w(400);scrollTo(0,0);"
cap carta pedido-vacio-seguimiento "await base();await pagarEnMesa();history.back();await w(450);"
cap carta deshacer-carta "q('[data-a=agregar][data-id=hamburguesas-bacon-burger]').click();await w(200);q('.prod[data-id=hamburguesas-bacon-burger] [data-a=menos]').click();await w(250);"
