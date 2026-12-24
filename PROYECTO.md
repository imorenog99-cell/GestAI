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
