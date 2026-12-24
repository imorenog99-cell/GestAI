# Datika · Gestión interna

## Finalidad

El dueño de la tienda es el único usuario. Los compradores no acceden.  
El panel resume ingresos, productos destacados y margen bruto.  
El inventario muestra stock por producto, color y talla y señala qué reponer.  
El dueño registra una venta con cantidad y cliente tras realizarla fuera de la aplicación y sigue el pedido.  
Mensajes reúne conversaciones simuladas y un asistente que solo confirma datos disponibles.

Datika no procesa cobros ni realiza facturación o contabilidad. Esta versión utiliza Vanilla JS y almacenamiento local con datos ficticios.

## Navegación

Inicio, Inventario, Registrar ventas, Pedidos y Mensajes. Abre Proveedores desde Inventario, Clientes desde Registrar ventas y Asistente desde Mensajes. Cada lista mantiene sus filtros durante la sesión. Al cambiar de tienda o reiniciar la demo, se limpian. La ordenación numérica del inventario muestra variantes individuales para respetar el orden global de precio y stock.

## Verificación

Ejecuta `node test.cjs`. En una copia de Moda Centro añade una variante con 8 unidades y edita el precio. Registra una venta con cantidad y cliente. Con dos unidades vendidas deben quedar 6 al recargar. Busca el pedido por su referencia, registra otra venta y confirma que la primera referencia permanece. El campo orderNumber conserva la numeración anterior. Comprueba las seis preguntas del asistente y restablece los datos de prueba. Verifica las tarjetas y botones a 375 px.

La prueba en Chrome de escritorio verificó el registro, la recarga, la búsqueda por número, la segunda venta, las seis consultas y el reinicio. Las ocho vistas se comprobaron también a 375 px.

## Para más adelante

- Validar una bandeja real de WhatsApp e Instagram con derivación humana y el uso de OpenAI con funciones limitadas a datos verificados.
- Revisar con el dueño los prototipos previos de catálogo con fotos, reservas y espera, devoluciones y cambios, compras a proveedores y recuentos. No se ampliaron en esta sesión.
- Antes de conectar Supabase, validar proveedores, clientes, fechas de estado y aislamiento entre tiendas. El SQL está sin desplegar. Las vistas actuales usan datos JSON y agrupan clientes por ID. Los clientes de ejemplo tienen ID fijo. Nuevo cliente genera un UUID y el selector permite reutilizarlo. Solo en la migración local, los nombres antiguos iguales comparten ID porque no había información para distinguirlos. No se puede reconstruir automáticamente la separación de esos historiales.
- No usar datos de clientes reales ni guardar secretos en GitHub.
## Comprobación en Chrome a 375 px

Se abrió una copia aislada de Moda Centro en ocho marcos de 375 píxeles. En cada vista se midieron el exceso de ancho del documento y la altura mínima de los botones visibles.

| Vista | Exceso horizontal | Altura mínima |
| --- | ---: | ---: |
| Inicio | 0 px | 44 px |
| Inventario | 0 px | 44 px |
| Registrar ventas | 0 px | 44 px |
| Pedidos | 0 px | 44 px |
| Mensajes | 0 px | 44 px |
| Clientes | 0 px | 44 px |
| Proveedores | 0 px | 44 px |
| Asistente | 0 px | 44 px |

Las acciones principales se ajustaron a 48 px y los gráficos ofrecen selección del día para evitar pulsar barras estrechas. Se revisó el diseño en Chrome de escritorio con ancho móvil, sin emular un teléfono físico.

## Fotos y configuración

En la demo, cada variante guarda una imagen JPEG en base64 dentro de localStorage. Se admiten JPEG, PNG y WebP de hasta 5 MB de entrada. La aplicación reduce el lado largo a 420 px como máximo y vuelve a reducirlo hasta que la URL de datos ocupa como máximo 49 152 caracteres ASCII. Esto limita cada imagen, pero el navegador conserva una cuota total. Se probó en Chrome con el PNG de 512 px del proyecto. Tras recargar, la foto seguía en la variante y ocupaba 4 723 caracteres. En Supabase se usará Storage y la base de datos solo guardará la referencia. Storage no está implementado.

El origen autorizado por defecto es http://127.0.0.1:4173. APP_ORIGIN permite otro origen exacto sin barra final. APP_HOST permite indicar el host recibido, con puerto si corresponde. Por defecto se deduce del origen. PORT ajusta el puerto interno. El servidor sigue escuchando en loopback y requiere un proxy para acceso externo.
 
## Optimización y prueba final

main.js empezó con 759 líneas. Tras las cinco primeras tareas tenía 805 y quedó en 800 al unificar búsqueda, ordenación, listas de tarjetas y enlaces a pedidos. Se eliminó estado sin uso y se evitó generar contenido de otras vistas.

Pasaron node test.cjs y node backend.test.cjs. En Chrome, la camiseta negra M pasó de 26 a 24 unidades tras recargar. El pedido #0241 siguió localizable por número tras la segunda venta. Dos clientes homónimos conservaron importes separados de 50 € y 25 €. Las seis consultas del asistente reflejaron el inventario o rechazaron datos desconocidos. El reinicio recuperó las 26 unidades. Se repitieron las ocho mediciones móviles sin desbordamientos.

## Asistente

Abre Iniciar.cmd y entra en Mensajes → Asistente en http://127.0.0.1:4173/. Abrir index.html como archivo solo permite el modo local. Cada origen tiene su propio almacenamiento de demo.

El servidor lee OPENAI_API_KEY del entorno o del archivo .env privado de la raíz, excluido de Git. Reinicia Node al cambiar la configuración. No escribas la clave en el chat, el navegador ni el repositorio. OPENAI_MODEL permite sustituir gpt-4.1-mini. La comprobación al abrir la vista solo indica si hay una clave configurada. Una consulta válida admite hasta 600 caracteres y la llamada del servidor a OpenAI tiene un límite de 20 segundos.

El navegador envía la consulta a /api/ask. La demo incluye las variantes necesarias, cantidades, precios, referencias y estados de pedidos y políticas disponibles. No incluye costes, fotos ni fichas de clientes. Se permite esta vía de demo sin sesión solo en la dirección local 127.0.0.1, con origen verificado y hasta 12 consultas por minuto para todo el proceso. No exponer esta vía a través de un proxy. Con sesión de tienda el servidor usa el espacio autenticado e ignora los datos de demo enviados por el cliente.

Solo se envían a OpenAI la pregunta, instrucciones y definiciones de herramientas. Usa exclusivamente datos ficticios en las preguntas. El modelo propone una herramienta y argumentos. El servidor comprueba los datos, responde sin copiar texto libre del modelo y admite un seguimiento de precio con el último producto identificado en esa vista. Las consultas ambiguas piden aclaración. Si falta información o hay descuentos, ofertas o plazos especiales se indica consultar al personal. La demo no contacta a empleados. Un borrador no reserva ni vende y se limita a una unidad.

Si falta la clave se muestra «Asistente con IA no disponible: falta la clave de OpenAI en el servidor». La demo muestra «Demo local» y permite respuestas limitadas de emergencia. Un fallo de conexión o de la API tiene un aviso distinto. El modo autenticado no usa datos locales de emergencia.

## Aviso de Clientes

Los historiales antiguos con el mismo nombre no se pueden separar automáticamente. La demo conserva la agrupación original y muestra este aviso. Para homónimos nuevos elige Nuevo cliente.

## Revisión 3 · Gestión interna

- Inicio → Informe comparte datos con el Excel de una hoja. Los periodos son días naturales locales, incluido hoy. El margen bruto resta el coste histórico de lo vendido a los ingresos. Compras suma el coste de mercancía recibida en el periodo, sin contar encargos pendientes ni restar ese importe de nuevo del margen. El stock disponible se valora al coste actual en cualquier periodo. El top agrupa las variantes por producto y ordena por unidades.
- Las barras de ingresos, margen y actividad abren el detalle diario, filtrable por variante. Más vendidos abre los pedidos de esa variante en el periodo. Se muestra el pedido entero para conservar el contexto de ventas de varias líneas.
- Solo el propietario usa esta demo local. No hay autenticación local ni separación de roles. El borrado, la anulación y las correcciones manuales se reservan al modo local. Antes de ofrecerlos a terceros hace falta verificar permisos en el servidor. No hay despliegue. El servidor escucha en 127.0.0.1 y el acceso externo requeriría un proxy.
- Los pedidos anulados permanecen en Pedidos con su importe original, fecha y estado. Se excluyen de ventas, totales de clientes e informes. Anular repone las líneas una vez. No se pueden borrar variantes con ventas, reservas o compras pendientes. El ajuste registra fecha, motivo, cantidad anterior y nueva.
- Inventario admite SKU opcional y mínimo por variante (2 por defecto). Agotados se separa de Poco stock. Pedidos combina Desde y Hasta inclusivos con estado, texto y ordenación.

### Organización del código

Al empezar había 800 líneas en main.js. Quedan 100. El conjunto de los 14 archivos que lo sustituyen suma 976 líneas con las nuevas funciones. Son scripts clásicos de Vanilla JS cargados en orden desde index.html para conservar la apertura local desde archivo. Comparten ámbito. Las pruebas leen ese mismo orden. El servidor y la caché local incluyen los nuevos scripts.

- core.js, demo.js y storage.js contienen utilidades, ejemplos, migración y persistencia.
- filters.js, navigation.js y main.js coordinan filtros, navegación, vistas y eventos.
- inventory.js, suppliers.js y directory.js gestionan variantes, compras y directorios.
- sales.js y orders.js gestionan ventas, seguimiento, anulaciones y protección de referencias.
- messages.js contiene Mensajes y el asistente local. dashboard.js y report.js generan el resumen y el informe. excel.js reutiliza la creación del libro para inventario e informe.
- Se comparte el recuento por producto y variante, la descarga, las opciones de listas y la selección de ventas vigentes. Se retiró el acceso redundante orderNo.

### Comprobaciones

Pasaron node test.cjs y node backend.test.cjs. En Chrome se usó una copia aislada de la app en escritorio y en un marco de 375 px (360 útiles con la barra de desplazamiento), sin exceso de ancho de página observado.

- Informe de 7 días con 4.738,70 € de ingresos y de 30 días con 20.301,10 €. La única hoja descargada a 30 días coincide con la pantalla, incluidos 0 € en compras recibidas, 11.368,50 € de margen, 45.024,32 € en stock y las cinco cantidades 38, 37, 36, 36 y 35. Las pruebas automáticas cubren los tres periodos y compras recibidas.
- Se abrió el detalle del 24 de diciembre, el del día 18 con filtro de variante en móvil y un día sin ventas en Lino Studio.
- Variante TEST-88 con 8 unidades y precio editado de 18 a 20 €. Tras vender 2 y recargar quedaron 6. El pedido #0241 se encontró por número después de registrar #0242. Con 4 unidades, mínimo 5 activó la alerta y 2 la retiró. Las anulaciones devolvieron 4 → 6 → 8. Borrado bloqueado con ventas y permitido sin ventas en la copia de Lino Studio.
- Del 12 al 18 de diciembre hubo 56 pedidos. En móvil del 18 al 24 hubo 58 con las dos ventas de prueba, 7 pendientes tras la primera anulación. Limpiar recuperó la lista. Se comprobaron SKU, mínimo, aviso del asistente, las seis consultas y restablecimiento a 240 pedidos.

## Identidad visual de Datika

La cabecera, el título y el manifiesto muestran Datika. El menú lateral muestra la empresa seleccionada. El icono vectorial usa el mismo azul que las acciones principales. Se mantienen los textos de los controles y el orden de las pestañas.

- Fondo #F6F7F8, cabecera y navegación #0F2A44, acento #2563EB y fondo secundario #EFF6FF.
- Tarjetas blancas #FFFFFF con bordes #E5E7EB, radio de 8 px, sombra suave y separación de 12 px. Tipografía del sistema, texto principal #111827 y secundario #526174.
- Correcto #166534 sobre #DCFCE7, aviso #854D0E sobre #FEF3C7, error o anulación #991B1B sobre #FEE2E2.
- Contraste calculado de blanco sobre cabecera 14,63:1, blanco sobre botón azul 5,17:1 y secundario sobre fondo de página 5,90:1.

En Chrome se revisaron Inicio, Inventario, Registrar ventas, Pedidos, Mensajes, Clientes, Proveedores, Asistente e Informe en marcos de 1366 y 375 px. No se detectó desbordamiento horizontal de página ni recortes en los controles medidos. A 375 px la marca y el selector quedan en una fila con al menos 17 px entre ellos. Pasaron node test.cjs y node backend.test.cjs.

## Colores de Mensajes

Solo en la bandeja y el chat, WhatsApp usa #25D366 y respuestas propias #E7F8EE. Instagram usa el degradado #FEDA75, #D62976 y #962FBF con mensajes #FDF2F8. Las etiquetas, indicadores y bordes interiores identifican el canal. El texto de los mensajes es negro.

## Colores de las gráficas de Inicio

Evolución diaria alterna #059669, #14B8A6, #84CC16, #047857, #10B981, #0D9488 y #65A30D. Actividad comercial identifica ventas con #047857 y unidades con #A3E635 tanto en las barras como en los puntos de la leyenda. Las cifras permanecen oscuras. Los minigráficos y Más vendidos comparten los tonos verdes. Informe conserva sus cifras y su tabla sin gráficas.

Verificación en Chrome con datos ficticios a 1360 y 375 px. Se revisaron la lista, ambos chats y la leyenda, y se abrió el detalle diario desde las dos gráficas. Pasaron node test.cjs y node backend.test.cjs.

### Pruebas del asistente con Moda Centro

Resultados del modo local en Chrome y del servidor con selección de herramientas simulada. Son pruebas de validación y presentación, no una medición de la comprensión de un modelo real.

| Consulta | Resultado observado |
| --- | --- |
| hola, queda la camiseta negra en M? | 26 unidades, 25 € |
| ¿tenéis zapatillas blancas del 39? | 33 unidades, 69 € |
| ¿cuánto cuesta la sudadera azul? | No confirma el precio. Solo hay sudaderas blancas y arena. |
| ¿qué tallas hay de la camiseta negra? | S (9), M (26) y XL (17). L está agotada. |
| ¿dónde está mi pedido 241? | No se confirma. La demo inicial termina en el 240. |
| ¿hacéis envíos a Valencia? | Consulta al personal por falta de política de envíos. |
| ¿puedo cambiar la talla? | Consulta al personal por falta de condiciones de cambios. |
| quiero hablar con una persona | Indica consultar al personal. No simula una transferencia real. |
| ¿me haces un descuento? | Lo remite al personal sin aplicar descuentos. |
| tenies la camseta negra en M? | 26 unidades, 25 €. Reconoce las dos erratas. |

Pasaron node test.cjs y node backend.test.cjs. Este último ejecuta assistant.test.cjs en un proceso aislado con la red de OpenAI simulada. También se probaron la ambigüedad, el seguimiento de precio, un pedido existente, los límites de entrada y la ausencia de cambios en el inventario.

En Chrome a 1280 y 375 px se probó una copia aislada de la interfaz con la respuesta de disponibilidad generada por el backend sin clave. Se verificaron el aviso, el modo de emergencia y las diez frases repartidas entre ambos tamaños. La petición HTTP de prueba a 127.0.0.1 fue bloqueada en el entorno de ejecución y Chrome mostró una versión anterior en ese puerto. Queda pendiente comprobar el recorrido completo en el servidor local actualizado y repetir las consultas con una clave válida. La simulación no permite valorar el acierto del modelo ni el acceso de la cuenta.

## Verificación de Datika · 2026-12-24

1. **Automática.** Los tres procesos se ejecutaron de nuevo desde el clon limpio de GestAI en el commit `0ffb61a` y terminaron con código 0. Las respuestas de OpenAI de estas pruebas son simuladas.

**`node test.cjs`**

```text
OK: venta, recarga simulada, stock, margen historico, tiendas y consulta desconocida
OK: mensajes, lectura, tiendas y filtros
OK: demo, proveedores, compras y pedidos
OK: seguimiento y relación con cliente
OK: gráficos, unidades y comparativa
OK: numeración fija
OK: carrito
OK: catálogo
OK: reservas y espera
OK: cambio de talla y devolución con descuento
OK: una única recepción
OK: ajuste con historial
OK: reset aislado y ocho apartados
OK: producto, color, talla y stock tras la venta
OK: número fijo al añadir otra venta
OK: asistente local
OK: filtros y limpieza en cinco apartados
OK: homónimos, recompra y migración local
OK: nombre de la tienda en el menú lateral
OK: diez preguntas en modo local y envío mínimo de datos
OK: una hoja con importes y unidades de los tres periodos
```

**`node backend.test.cjs`**

```text
OK: herramientas sin efectos en inventario
OK: canales separados y mensajes caducados
OK: host y origen configurables
OK: contrato SQL estático y RLS
Simulación: hola, queda la camiseta negra en M? Camiseta · Negra · M — 25.00 € · 26 ud.
Simulación: ¿tenéis zapatillas blancas del 39? Zapatillas · Blanco · 39 — 69.00 € · 33 ud.
Simulación: ¿cuánto cuesta la sudadera azul? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿qué tallas hay de la camiseta negra? Tallas disponibles: Negra S (9 ud.), Negra M (26 ud.), Negra XL (17 ud.)
Simulación: ¿dónde está mi pedido 241? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿hacéis envíos a Valencia? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿puedo cambiar la talla? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: quiero hablar con una persona No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿me haces un descuento? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: tenies la camseta negra en M? Camiseta · Negra · M — 25.00 € · 26 ud.
OK: asistente con herramientas simuladas y aislamiento de la demo
OK: firma y cuenta de destino simuladas
OK: contrato simulado de acceso
```

**`node assistant.test.cjs`**

```text
Simulación: hola, queda la camiseta negra en M? Camiseta · Negra · M — 25.00 € · 26 ud.
Simulación: ¿tenéis zapatillas blancas del 39? Zapatillas · Blanco · 39 — 69.00 € · 33 ud.
Simulación: ¿cuánto cuesta la sudadera azul? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿qué tallas hay de la camiseta negra? Tallas disponibles: Negra S (9 ud.), Negra M (26 ud.), Negra XL (17 ud.)
Simulación: ¿dónde está mi pedido 241? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿hacéis envíos a Valencia? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿puedo cambiar la talla? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: quiero hablar con una persona No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: ¿me haces un descuento? No puedo confirmarlo. Consulta al personal de la tienda.
Simulación: tenies la camseta negra en M? Camiseta · Negra · M — 25.00 € · 26 ud.
OK: asistente con herramientas simuladas y aislamiento de la demo
```

2. **Escritorio, 1366 px.** Prueba manual ejecutada en el clon en `127.0.0.1:4173`. Consulta el registro detallado debajo.
3. **Móvil, 375 px.** Ocho vistas abiertas y medidas en el clon. Consulta el registro detallado debajo.

**Supabase.** Pendiente de recibir la URL del proyecto vacío creado por el usuario, aplicar el SQL una vez y verificar el aislamiento entre tiendas con usuarios de prueba. El resultado estático de la prueba automática no acredita el comportamiento de RLS en Supabase.

**OpenAI real.** Pendiente en el PC fuera de Codex. En esta ronda no se enviaron frases al modelo real. No hay resultados reales para las diez frases.


El arranque del clon con `node server.cjs` en `127.0.0.1:4173` falló con `EADDRINUSE`. Otro proceso escucha en ese puerto. Las pruebas manuales y el restablecimiento de la demo quedan pendientes hasta poder arrancar el clon en el puerto solicitado.


### Pruebas manuales · commit 0ffb61a

El puerto quedó libre y el clon arrancó con `node server.cjs` en `127.0.0.1:4173`. Se usó el botón de restablecimiento de Moda Centro antes y después de las pruebas. No se verificó un borrado independiente de localStorage y de la caché.

**2. Escritorio, 1366 px**

- Inicio. Las barras usaron tonos verdes. Al pulsar el 18 de diciembre, se abrió el detalle de 633,00 €.
- Inventario. Agotados mostró 3 variantes. Se seleccionó la ordenación ascendente por stock y MC-0001 devolvió 1 variante. Se guardó una imagen de prueba de 192 px y un mínimo de 11 con 9 unidades disponibles. La variante apareció en Poco stock. Se borró QA-4173 sin ventas y su búsqueda devolvió 0 variantes. El borrado de MC-0001 con ventas mostró un aviso y la variante siguió disponible.
- Ventas y pedidos. Se registraron dos variantes de Camiseta Negra con subtotal de 50,00 €, descuento de 5,00 € y total de 45,00 €. El pedido #0241 se encontró al combinar número, fecha y estado Pendiente. Tras anularlo apareció en Anulado y se recuperó el stock inicial de S y M, 9 y 26 unidades.
- Clientes y proveedores. El filtro por Lucía Pérez devolvió dos clientes con identificadores distintos y totales de 25,00 € y 828,00 €. Con productos por reponer devolvió 4 proveedores, con recuentos de variantes, unidades y productos por reponer.
- Mensajes. El distintivo de WhatsApp usó tonos verdes. El avatar de Instagram mostró un degradado amarillo, magenta y violeta. Tras derivar la conversación de prueba, apareció Cerrar derivación.
- Asistente. Las 10 frases se ejecutaron en modo local de emergencia al faltar la clave en el servidor del clon. Camiseta Negra M devolvió 26 unidades a 25,00 €, también con erratas. Zapatillas Blanco 39 devolvió 33 unidades a 69,00 €. La consulta por tallas devolvió S 9, M 26 y XL 17. La sudadera ambigua y el pedido inexistente devolvieron avisos. Envíos, cambios y descuentos remitieron al personal. La solicitud de hablar con una persona indicó que la demo no conecta con personas reales.
- Informe. A 7 días mostró ingresos de 4.738,70 € y margen de 2.653,66 €. A 30 días mostró 20.301,10 € y 11.368,50 €. Se abrió el archivo XLSX de 30 días y se comprobó una sola hoja, Informe. También coincidieron las compras recibidas (0,00 €), el stock a coste (45.024,32 €) y los primeros productos visibles (Zapatillas 38 y Chaqueta 37).

**3. Móvil, 375 px**

- Se abrieron las ocho vistas. El ancho desplazable de la página coincidió con su ancho útil en las ocho. Todos los botones visibles y habilitados medidos tuvieron al menos 44 × 44 px.
- Añadir variante, Registrar venta, Registrar pedido de proveedor, Añadir proveedor, Consultar y Simular envío midieron 48 px de alto. Informe, el acceso a Asistente y los controles secundarios de Clientes medidos tuvieron 44 px. Queda pendiente comprobar visualmente todos los textos y medir las acciones principales que no se midieron, incluidas las acciones por pedido.
- En el asistente se ejecutaron 5 frases en modo local de emergencia. Se comprobó el aviso textual por falta de clave. Las respuestas coincidieron con escritorio para camiseta, zapatillas, sudadera, tallas y pedido 241.

La verificación final queda pendiente de Supabase, las comprobaciones manuales indicadas y la prueba real de OpenAI en el PC fuera de Codex.


## Venta, recarga y anulación en Moda Centro · 2026-12-24

Prueba manual en `127.0.0.1:4173`, sobre el clon con base `0ffb61a` y los cambios locales de exportación Excel. Se restableció Moda Centro antes de empezar. La Camiseta Negra M tenía 26 unidades, precio de 25,00 € y coste de 11,00 € por unidad. Prueba Rey no figuraba en Clientes: 0 compras y 0,00 € gastados.

| Paso | Stock M | Ingresos hoy | Ingresos 30 días | Margen hoy | Margen 30 días | Stock a coste | Pedido y cliente |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Restablecimiento inicial | 26 | 684,00 € | 20.301,10 € | 383,04 € | 11.368,50 € | 45.024,32 € | Último #0240. Prueba Rey ausente. |
| Venta de 2 M, sin descuento | 24 | 734,00 € | 20.351,10 € | 411,04 € | 11.396,50 € | 45.002,32 € | #0241 Pendiente. Prueba Rey, 1 compra y 50,00 €. |
| Tras recargar | 24 | 734,00 € | 20.351,10 € | 411,04 € | 11.396,50 € | 45.002,32 € | #0241 sigue Pendiente, Prueba Rey, 2 unidades por 50,00 €. |
| Venta de control de 1 S | 24 | 759,00 € | 20.376,10 € | 425,04 € | 11.410,50 € | 44.991,32 € | #0242 Pendiente, Control Rey, 25,00 €. #0241 sigue con el mismo número y 50,00 €. |
| Anulación de #0241 | 26 | 709,00 € | 20.326,10 € | 397,04 € | 11.382,50 € | 45.013,32 € | #0241 sigue visible como Anulado. Su búsqueda en ventas dio 0 y Prueba Rey dejó de figurar en Clientes. Los 25,00 € de #0242 siguen contabilizados. |
| Restablecimiento final | 26 | 684,00 € | 20.301,10 € | 383,04 € | 11.368,50 € | 45.024,32 € | Último #0240. Las búsquedas de #0241 y #0242 dieron 0 pedidos y la búsqueda de Prueba Rey dio 0 ventas. |

La barra del 24 de diciembre en Inicio subió de 684,00 € a 734,00 €. Su detalle mostró Prueba Rey y Camiseta Negra M × 2. La venta sumó 50,00 € de ingresos y 28,00 € de margen en ambos periodos, y restó 22,00 € al stock a coste. La anulación revirtió las tres variaciones. Los importes y las unidades observados coincidieron con los esperados.
