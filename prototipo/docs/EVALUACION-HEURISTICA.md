# Evaluación heurística · Pide desde tu mesa

Revisión experta del prototipo antes del estudio con clientes. Recorrí las 10 tareas de `docs/USABILIDAD.md` en un teléfono de 390 px y contrasté cada pantalla con las 10 heurísticas de Nielsen.

**Esto no reemplaza el estudio.** Una revisión experta encuentra problemas probables; solo los clientes confirman cuáles pesan de verdad. Lo marcado como **Hipótesis** es justo lo que hay que observar en las sesiones.

Gravedad: 4 bloquea · 3 grave · 2 moderado · 1 menor (la misma escala de la guía del estudio).

## Corregido en esta revisión
| # | Gravedad | Heurística | Problema | Cambio |
|---|---|---|---|---|
| H1 | 4 | Coincidencia con el mundo real · Prevención de errores | La app decía "Tasa BCV de hoy" aunque la tasa cargada fuera de otro día (hoy es 11/11 y la tasa es del 10/11). Si el local olvida actualizarla, la app afirma algo falso sobre el precio. | La etiqueta solo dice "de hoy" si la fecha coincide con hoy en Caracas; si no, dice "Tasa BCV del 10/11/2026". Aplica a Bienvenida, Carta y Tu pedido. |
| H2 | 3 | Visibilidad · Reconocer antes que recordar | Las hamburguesas se agregan con un toque, así que la única forma de pedir papas extra es tocar el nombre, y nada lo decía. Afecta directamente a la T2. | El subtítulo de la sección dice "Toca el nombre para agregar papas fritas por US$ 2,99." |
| H3 | 2 | Flexibilidad · Coincidencia con el mundo real | En la carta, tocar la descripción de un producto no hacía nada; la gente toca la fila entera esperando ver el detalle. | Tocar el nombre o la descripción abre la hoja del producto. Para teclado y lector de pantalla, el control sigue siendo el nombre. |

## Hipótesis para observar en el estudio
| # | Gravedad estimada | Tarea | Qué podría pasar | Qué mirar |
|---|---|---|---|---|
| H4 | 3 | T4 | "Editar" en Tu pedido es un enlace pequeño junto al precio. Algunas personas podrían borrar la línea y volver a agregarla. | Si quitan y agregan en vez de editar; toques muertos sobre el nombre de la línea. |
| H5 | 3 | T10 | Para ver el comprobante del primer pedido hay que elegirlo en la lista de pedidos de Seguimiento; el botón "Ver comprobante" abre el del pedido que se está viendo. | Si abren el comprobante equivocado; cuánto tardan en ver la lista. |
| H6 | 2 | T6, T9 | Con efectivo o débito el botón dice "Pagar Bs x" (lo pide la especificación), aunque el cobro es en la mesa. Puede hacer creer que ya se cobró. | Comentarios tipo "¿ya pagué?"; dudas en Seguimiento. |
| H7 | 2 | T3 | La confirmación de edad aparece después de tocar "Agregar". Puede sorprender o leerse como error. | Si leen el texto o cierran sin confirmar (hojas cerradas con X o fuera). |
| H8 | 2 | T7 | "Mesonero" solo avisa; no hay forma de decir para qué (cuenta, servilletas, ayuda). | Si esperan elegir un motivo; si lo usan para cosas que la app ya resuelve. |
| H9 | 2 | T1 | En la carta, la Polarcita ya muestra "Desde Bs 1.177,20": la tarea se puede resolver sin abrir el producto. No es un problema de la app, pero baja lo que mide esa tarea. | Si la resuelven desde la carta; considerar otra tarea de precio en la ronda 2. |
| H10 | 1 | Todas | La pestaña "Estudio" del borde izquierdo es angosta (20 px) para no tapar la carta. Un participante podría tocarla sin querer. | Toques en la pestaña registrados como apertura del panel por el participante. |

## Pendiente del local (no es diseño)
- **Horario**: "Abierto hasta las 4 am" sale de la configuración y no calcula si el local está cerrado. Falta la hora de apertura.
- **Tasa diaria**: alguien del local tiene que cargar la tasa y su fecha cada día. Con H1 la app ya no miente si se olvida, pero los precios quedan con la tasa vieja.
- **Pago móvil**: banco, teléfono y RIF son marcadores ("[BANCO DEL LOCAL]"); sin el teléfono real no aparece su botón "Copiar".
- **Reembolso al cancelar**: con Pago móvil la app dice "te devolvemos"; el local tiene que decidir cómo y en cuánto tiempo.

## Lo que ya cumple bien
- Prevención y recuperación de errores: deshacer al quitar, cancelar el pago en curso, confirmación para cancelar el pedido, borradores en las hojas, botón atrás del teléfono que cierra hojas.
- Visibilidad del estado: barra de pedido, pedido en curso en la carta, línea de tiempo con estado por estación, avisos con anuncio para lector de pantalla.
- Consistencia: una acción, una etiqueta; un solo botón dorado por pantalla; los mismos componentes en todas las hojas.
- Accesibilidad verificada automáticamente en 360, 390 y 430 px: sin scroll horizontal, sin texto menor de 13 px, objetivos táctiles de 44 px o más (salvo H10), contraste AA.
