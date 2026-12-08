# Estudio de usabilidad · Pide desde tu mesa

Kit para probar el prototipo con clientes reales en Republic Beer Garden. Incluye el plan, el guion del moderador, las tareas con sus criterios, los cuestionarios, cómo registrar con la app y cómo analizar.

## 1. Qué queremos saber
1. ¿Un cliente puede pedir y pagar desde la mesa sin ayuda, de noche y con el teléfono en la mano?
2. ¿Dónde se traba: encontrar productos, elegir presentación, notas, corregir, pagar, seguir el pedido?
3. ¿Entiende los precios en bolívares con referencia en dólares, el servicio y el IGTF?
4. ¿Se descubren las acciones secundarias: editar una línea, deshacer, cancelar, comprobante?
5. ¿Le daría confianza usarlo de verdad? (SUS y comentarios)

**Antes de la primera sesión**, lee `docs/EVALUACION-HEURISTICA.md`: las hipótesis H4 a H10 dicen en qué tareas mirar con más atención y qué señal buscar.

## 2. Quiénes y cuántos
- **5 a 8 personas por ronda.** Con 5 aparecen la mayoría de los problemas graves; corrige y repite con otras 5.
- **Mezcla**: clientes frecuentes y nuevos, distintas edades, al menos 2 que usen poco el teléfono, al menos 1 con lentes.
- **Mayores de 18 años** (hay tareas con alcohol; es simulado, pero el contexto lo pide).
- Que **no** sean del equipo ni conozcan el prototipo.
- Agradecimiento sugerido: algo de la casa al terminar. **Lo decide el local.**

## 3. Logística
- **Lugar y hora**: en una mesa del local, en horario real (luz baja y ruido de verdad). Evitar la hora pico para no estorbar al servicio.
- **Duración**: 20 a 25 minutos por persona (5 de bienvenida, 12 a 15 de tareas, 5 de cuestionario).
- **Equipo**: un teléfono de prueba cargado (no el del participante, así no queda nada en su teléfono), brillo al 60 %, la app abierta en
  `dist/app/index.html?mesa=12&dia=2&estudio=1`. Un segundo teléfono o una libreta para el observador.
- **Roles**: un moderador (lee las tareas y maneja el panel) y, si se puede, un observador que solo anota.
- **Antes de la primera sesión**: una sesión piloto con alguien del equipo para cronometrar y practicar el panel.

## 4. Consentimiento (leer en voz alta)
> Gracias por ayudarnos. Estamos probando una app para pedir desde la mesa. **No te estamos evaluando a ti, evaluamos la app**: si algo no se entiende, es culpa de la app y eso es justo lo que queremos encontrar.
> Te pediré hacer unas tareas cortas. Piensa en voz alta: dime qué buscas, qué esperas que pase y qué te confunde.
> **No vamos a pedirte ningún dato personal.** Usarás un teléfono nuestro. Anotamos lo que tocas en la app y tu opinión, con un código (por ejemplo, P03), no con tu nombre. **No grabamos audio ni video.**
> Los pagos son de prueba: no se cobra nada. Puedes parar cuando quieras. ¿Te parece bien?

Solo si dice que sí. Si quieres grabar la pantalla, pídelo aparte y anota la respuesta.

## 5. Guion del moderador
**Antes**
1. Abre el panel (pestaña "Estudio" en el borde izquierdo) y escribe el código del participante (P01, P02...).
2. Comprueba que la app esté en la Bienvenida de la mesa 12.

**Durante cada tarea**
1. En el panel, toca **Empezar** y lee la tarea en voz alta, tal como está escrita (está en el panel y en la tabla de abajo).
2. Entrégale el teléfono. **No ayudes** ni señales. Si pregunta, devuélvele la pregunta: "¿Qué harías si estuvieras solo?".
3. Ayuda solo si lleva 2 minutos trabado o se frustra. Si ayudas, el resultado es **Con ayuda**.
4. Cuando diga que terminó (o se rinda), abre el panel. El tiempo se detiene en ese momento.
5. Marca el resultado, pregúntale la facilidad (1 a 7, SEQ) y anota lo que observaste: dónde dudó, qué dijo, qué esperaba.

**Frases útiles**: "¿Qué esperabas que pasara?", "¿Qué te dice esta pantalla?", "¿Dónde buscarías eso?". **Evita**: "¿Viste el botón de...?", "Es fácil, solo...".

**Después**: pestaña **Cuestionario** (SUS, 10 frases, del 1 al 5) y comentarios. Luego **Herramientas > Descargar resultados (JSON)** y, antes del siguiente participante, **Nueva sesión**.

## 6. Tareas
El panel muestra si el criterio se cumplió (lo revisa la app), pero **el resultado lo decide el moderador**.

| # | Tarea (leer así) | Se cumple cuando |
|---|---|---|
| T1 | Quieres una Polarcita, pero sola, no el tobo. Averigua cuánto cuesta. | Abre la Polarcita y elige "Unidad". |
| T2 | Pide una Bacon Burger con papas fritas extra. | Hay una Bacon Burger con papas en el pedido. |
| T3 | Pide un tobo de Polarcita y pide que te traigan vasos para 4. | Tobo de Polarcita con la nota en el pedido (incluye confirmar la edad). |
| T4 | Te equivocaste: son 6 personas. Cambia lo de los vasos sin borrar el tobo. | Edita la línea y la nota dice 6. |
| T5 | Quita la Bacon Burger del pedido. Ahora imagina que te arrepentiste: recupérala. | Usa "Deshacer" y la Bacon Burger vuelve. |
| T6 | Paga con Pago móvil y pide factura a nombre de Inversiones Caroní, C.A., RIF J-12345678-9. El pago es de prueba. | Pedido pagado con Pago móvil, a ese nombre y ese RIF. |
| T7 | Dime en qué va tu pedido. Luego llama al mesonero desde el teléfono. | Está en el seguimiento y toca "Mesonero". |
| T8 | Se acabaron las cervezas. Pide otra ronda igual a la anterior. | Toca "Pedir otra ronda" y la Polarcita vuelve al pedido. |
| T9 | Paga esa ronda con tarjeta de débito. Justo después te avisan que ya no la quieren: cancélala. | Cancela el pedido nuevo. |
| T10 | Busca el comprobante de tu primer pedido y guárdalo. | Toca "Guardar comprobante". |

**Preguntas de cierre** (después del SUS, anótalas en comentarios):
- ¿Qué te pareció ver los precios en bolívares con la referencia en dólares? ¿Entendiste el servicio?
- ¿Usarías esto en vez de llamar al mesonero o subir a la barra? ¿Por qué?
- Si pudieras cambiar una sola cosa, ¿cuál sería?

## 7. Qué registra la app (modo estudio)
Solo con `?estudio=1`. Sin el parámetro, la app no registra nada.
- Tiempo y resultado de cada tarea, SEQ, notas, si se cumplió el criterio.
- Pantallas visitadas, hojas abiertas y **cómo se cerraron** (completada, X, Esc, atrás o tocando fuera).
- **Toques muertos**: toques sobre algo que no responde (señal de que la gente cree que eso se puede tocar).
- Uso del **botón atrás del teléfono** (separado de los "Volver" de la app), mensajes de error mostrados, uso de "Deshacer", búsquedas, opciones elegidas y avisos.
- Datos del teléfono: solo el tamaño de pantalla, si es táctil y si tiene el movimiento reducido activado.

**No registra** nombres, teléfonos ni datos personales. El nombre y el RIF de la T6 son de prueba. **Nada se guarda en el teléfono**: si cierras la página sin descargar, se pierde (la página te avisa antes).

## 8. Analizar
1. Abre `dist/estudio/analisis.html` en una computadora.
2. Arrastra los archivos `estudio-P0X-*.json` de todos los participantes.
3. Lee, en este orden:
   - **Tareas para revisar**: menos del 80 % lo logró solo, o la facilidad media (SEQ) es menor que 5,5.
   - **Dónde hubo fricción**: toques muertos, errores, hojas abandonadas y uso del botón atrás.
   - **Notas y comentarios**: el porqué detrás de los números.
   - **SUS**: 68 es el promedio de referencia. Menos de 51 es malo, más de 80,3 es excelente.
4. Descarga el resumen (CSV) o imprime el informe.

Con menos de 5 personas los porcentajes **orientan, no miden**: un problema que le pasa a 2 de 5 es real y vale corregirlo.

## 9. Gravedad de cada problema
| Nivel | Significa | Ejemplo |
|---|---|---|
| 4 Bloquea | No pudo terminar la tarea. | No encontró cómo pagar. |
| 3 Grave | Terminó con ayuda o con varios errores. | Borró y volvió a agregar porque no vio "Editar". |
| 2 Moderado | Dudó, pero lo resolvió solo. | Tocó la descripción esperando que abriera el producto. |
| 1 Menor | Detalle o comentario. | "El número de la mesa podría ser más chico". |

Prioriza por gravedad × cuántos participantes lo tuvieron.

## 10. Plantilla de informe
```
Ronda: 1   Fecha: __/__/____   Participantes: P01 a P0_
Moderador: ________   Observador: ________

Resumen en 3 líneas:
- ...

Métricas: tareas logradas sin ayuda __ %  ·  SUS promedio __  ·  tareas para revisar: __

Problemas encontrados (de mayor a menor prioridad):
1. [Gravedad _] Qué pasó · en qué tarea · cuántos (_ de _) · evidencia (nota, toque muerto, error)
   Propuesta de cambio: ...
2. ...

Lo que funcionó bien:
- ...

Decisiones para la siguiente ronda:
- ...
```
