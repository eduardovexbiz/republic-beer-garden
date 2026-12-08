#!/usr/bin/env bash
# tools/verificar-todo.sh · Construye y corre todas las revisiones automáticas.
# Uso: bash tools/verificar-todo.sh
set -e
cd "$(dirname "$0")/.."
BASE="file:///$(pwd | sed 's#^/\([a-z]\)/#\U\1:/#; s# #%20#g')/dist"
TMP=tools/estudio; mkdir -p "$TMP"
falla=0
seccion() { echo; echo "== $1"; }

seccion "Build"
node build.mjs
seccion "El mock de la propuesta sigue idéntico al original"
h=$(sha256sum dist/index.html | cut -c1-64)
if [ "$h" = "7595b97d66688f0a824d0f62903b72374cc6a6da467ae85bd795548e62f40e17" ]; then echo "OK"; else echo "FALLA: $h"; falla=1; fi
seccion "Contraste AA"
node tools/contraste.mjs | tail -1 || falla=1

corre() {  # url, archivo de prueba, ancho
  node tools/captura.mjs "$1" "$TMP/_x.png" --w "${3:-390}" --jsfile "$2" --wait 0 2>&1 | grep -v "^Captura" | sed 's/^js -> //'
}
seccion "Pruebas de flujo (modo normal)"
r=$(corre "$BASE/app/index.html?mesa=12&dia=2#inicio" tools/pruebas-flujo.js); echo "$r" | grep -E "FALLA|pasaron|fallaron|excepción" || echo "(sin resumen: revisar la salida)"; echo "$r" | grep -q "Todas las pruebas pasaron" || falla=1
seccion "Pruebas de flujo (con el modo estudio activo: el registro no cambia el comportamiento)"
r=$(corre "$BASE/app/index.html?mesa=12&dia=2&estudio=1#inicio" tools/pruebas-flujo.js); echo "$r" | grep -E "FALLA|pasaron|fallaron|excepción" || echo "(sin resumen: revisar la salida)"; echo "$r" | grep -q "Todas las pruebas pasaron" || falla=1
for w in 360 390 430; do
  seccion "Auditoría de pantallas a $w px"
  r=$(corre "$BASE/app/index.html?mesa=12&dia=2#inicio" tools/auditoria-vistas.js $w); echo "$r" | sort | uniq -c | head -12; echo "$r" | grep -q "Sin hallazgos" || falla=1
done
seccion "Sesión simulada del modo estudio"
node tools/captura.mjs "$BASE/app/index.html?mesa=12&dia=2&estudio=1#inicio" "$TMP/_x.png" --jsfile tools/prueba-estudio.js --wait 0 > "$TMP/_salida.txt" 2>&1 || true
node -e "
const fs=require('fs');const s=fs.readFileSync('$TMP/_salida.txt','utf8');const i=s.indexOf('js -> ');if(i<0){console.log(s);process.exit(1);}
const j=JSON.parse(s.slice(i+6,s.lastIndexOf('}')+1));const f=j.comprobaciones.filter(x=>!x.startsWith('OK'));
console.log(f.length?f.join('\n'):'Todas OK ('+j.comprobaciones.length+')');
if(j.datos) fs.writeFileSync('$TMP/ejemplo-prueba-automatica.json',JSON.stringify(j.datos,null,1));
fs.writeFileSync('$TMP/_prueba-analisis.js','window.__EJEMPLO__ = '+JSON.stringify(j.datos)+';\n'+fs.readFileSync('tools/prueba-analisis.js','utf8'));
process.exit(f.length?1:0);" || falla=1
seccion "Página de análisis"
r=$(corre "$BASE/estudio/analisis.html" "$TMP/_prueba-analisis.js" 1100); echo "$r" | grep -E "FALLA|pasaron|Hay fallas" || echo "(sin resumen)"; echo "$r" | grep -q "Todas las pruebas pasaron" || falla=1
rm -f "$TMP/_x.png" "$TMP/_salida.txt"
echo
if [ $falla = 0 ]; then echo "TODO EN VERDE"; else echo "HAY FALLAS"; exit 1; fi
