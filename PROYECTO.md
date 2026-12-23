# GestAI · Estado del prototipo

## Flujo de tienda

En Inventario, pulsa Vender y añade variantes al carrito. El descuento se indica en euros para toda la operación. El medio de pago es informativo. Al confirmar, se descuentan las unidades y se crea un único pedido pendiente. El número se guarda por tienda. Los pedidos antiguos reciben su número anterior al cargar. Cada reinicio de la demo crea una serie nueva.

Pedidos permite buscar, cambiar de estado y abrir el cliente. Los cambios de estado no descuentan existencias. Los clientes se agrupan por nombre, por lo que dos homónimos se confunden. El identificador de variante en las líneas es la posición del catálogo, que solo permite añadir y editar. No reordenar ni eliminar registros hasta migrar a identificadores independientes.

- Catálogo en Inventario. Fotos JPEG comprimidas para pruebas. Compartir abre el menú del dispositivo o permite copiar la ficha y descargar la foto.
- Reservar aparta una unidad. Sin existencias se crea una espera. La conversión a reserva es manual. Cancelar repone la unidad. Vender una reserva la descuenta una sola vez.
- Pedidos entregados permiten devolver unidades o cambiar a una talla disponible del mismo producto, color y precio. El descuento se prorratea y el último artículo absorbe el redondeo. La devolución reduce las ventas del periodo original. El reembolso monetario se gestiona fuera. Las ventas antiguas sin líneas requieren coincidencia de nombre, color y talla.
- Proveedores permite registrar una compra de una variante. Recibir confirma la entrega completa e incrementa existencias una sola vez. No se envían correos.
- El recuento excluye reservas. Guarda cantidad anterior, nueva, fecha y motivo.
- Inicio permite restablecer la tienda de prueba activa con confirmación. Se pierden sus ventas, mensajes, fotos y ajustes locales.

## Piloto externo sin desplegar

Solo usar cuentas y datos de prueba. El prototipo aún no está preparado para producción. La demo y el piloto no sincronizan datos entre sí. Las pruebas automáticas usan dobles de prueba y no verifican servicios reales.

1. Preparar un proyecto Supabase de pruebas vacío. Revisar y ejecutar supabase.sql una vez. Crear dos usuarios de prueba en Auth. Para cada uno insertar una fila en g_workspace con name y asignar su shop a g_members con el user_id de Auth. can_edit solo para el responsable. Los demás son lectores. No usar la clave de servicio en el navegador.
2. En un archivo .env local excluido de Git, configurar SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY. Reiniciar el servidor y abrir Acceso tienda. El token vive en memoria hasta recargar o caducar. Para cerrar la sesión local, pulsa Salir. No hay renovación automática.
3. Probar con dos navegadores. Confirmar que cada cuenta solo lee su tienda, que un lector no puede guardar y que dos escrituras simultáneas con la misma revisión no se sobrescriben. Verificar los resultados directamente en PostgreSQL. Comprobar restauración de copias antes de cualquier uso comercial.
4. El piloto guarda el estado completo en una columna JSONB por tienda con revisión. Los proveedores, clientes y pedidos se leen mediante vistas con permisos del usuario. Hay que separar las operaciones críticas en funciones de servidor antes de dar acceso a personal no confiable. No es un libro contable. Las fotos y los historiales grandes pueden agotar el espacio del navegador o el límite del servidor.
5. Para el asistente interno configurar OPENAI_API_KEY y opcionalmente OPENAI_MODEL. En Asistente se guardan políticas de la tienda. La API interpreta el texto con seis funciones y el servidor compone respuestas con datos de la cuenta. Las consultas sin resolver se registran para revisión en Mensajes. El borrador abre el carrito sin cobrar. No consultar con datos personales. No se responden automáticamente mensajes externos ni se expone el estado de pedidos a compradores sin verificar.
6. Para una sola tienda piloto, configurar META_SHOP, META_SECRET, META_VERIFY, META_VERSION, SUPABASE_SECRET_KEY, WA_PHONE_ID, WA_TOKEN, IG_ACCOUNT_ID e IG_TOKEN según los canales autorizados. La clave secreta de Supabase solo se usa en servidor para mensajes. Exponer únicamente /api/meta por HTTPS a través de un servidor controlado, nunca el servidor local completo. Configurar webhooks oficiales y probar firma, duplicados, cuenta destinataria y mensajes entrantes y salientes con cuentas de prueba. La bandeja recupera los últimos 500 mensajes al actualizar. La derivación marca atención humana. No hay notificaciones externas ni envío autónomo. Los adjuntos entrantes aparecen como marcador. Verificar las políticas vigentes de Meta antes de activar envíos.

## Comprobaciones

Ejecutar node test.cjs y node backend.test.cjs. Probar también en escritorio y móvil una venta de dos variantes con descuento, recargar, comprobar su número, entregar, cambiar talla y devolver. Verificar la foto, el selector de destino y el Excel. No guardar secretos, archivos de clientes ni credenciales en el repositorio.
