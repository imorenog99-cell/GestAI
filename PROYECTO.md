# GestAI · Gestión interna

## Finalidad

El dueño de la tienda es el único usuario. Los compradores no acceden.  
El panel resume ingresos, productos destacados y margen bruto.  
El inventario muestra stock por producto, color y talla y señala qué reponer.  
El dueño registra una venta con cantidad y cliente tras realizarla fuera de la aplicación y sigue el pedido.  
Mensajes reúne conversaciones simuladas y un asistente que solo confirma datos disponibles.

GestAI no procesa cobros ni realiza facturación o contabilidad. Esta versión utiliza Vanilla JS y almacenamiento local con datos ficticios.

## Navegación

Inicio, Inventario, Registrar ventas, Pedidos y Mensajes. Abre Proveedores desde Inventario, Clientes desde Registrar ventas y Asistente desde Mensajes. Cada lista mantiene sus filtros durante la sesión. Al cambiar de tienda o reiniciar la demo, se limpian. La ordenación numérica del inventario muestra variantes individuales para respetar el orden global de precio y stock.

## Verificación

Ejecuta `node test.cjs`. En una copia de Moda Centro añade una variante con 8 unidades y edita el precio. Registra una venta con cantidad y cliente. Con dos unidades vendidas deben quedar 6 al recargar. Busca el pedido por su referencia, registra otra venta y confirma que la primera referencia permanece. El campo orderNumber conserva la numeración anterior. Comprueba las seis preguntas del asistente y restablece los datos de prueba. Verifica las tarjetas y botones a 375 px.

La prueba en Chrome de escritorio verificó el registro, la recarga, la búsqueda por número, la segunda venta, las seis consultas y el reinicio. A 375 px se inspeccionó Inventario y la navegación. Queda revisar las demás vistas en móvil.

## Para más adelante

- Validar una bandeja real de WhatsApp e Instagram con derivación humana y el uso de OpenAI con funciones limitadas a datos verificados.
- Revisar con el dueño los prototipos previos de catálogo con fotos, reservas y espera, devoluciones y cambios, compras a proveedores y recuentos. No se ampliaron en esta sesión.
- Antes de conectar Supabase, validar proveedores, clientes, fechas de estado y aislamiento entre tiendas. El SQL está sin desplegar. Las vistas actuales usan datos JSON y agrupan clientes por nombre. Los clientes de ejemplo tienen ID fijo. Nuevo cliente genera un UUID y el selector permite reutilizarlo. Solo en la migración local, los nombres antiguos iguales comparten ID porque no había información para distinguirlos. No se puede reconstruir automáticamente la separación de esos historiales.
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
