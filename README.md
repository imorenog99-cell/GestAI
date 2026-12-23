# APP Gestión

Prototipo local de gestión para tiendas de moda. Incluye panel, inventario por variante, exportación a Excel, ventas y mensajería simulada.

## Probar

Con Node.js 22 o superior, ejecuta `node server.cjs` y abre http://127.0.0.1:4173/. En Windows también puedes usar `Iniciar.cmd`. Ejecuta `node test.cjs` para comprobar la lógica.

La tienda Moda Centro contiene datos ficticios. En Proveedores puedes crear proveedores y consultar sus variantes. Asigna cada proveedor al editar el inventario. Cada venta genera un pedido pendiente. El archivo supabase.sql es un borrador sin desplegar y la demo funciona solo en local.

## Colaborar

La aplicación actual está en `app/`. Consulta `PROYECTO.md` para conocer las decisiones de diseño.

Usa datos ficticios. El inventario, las ventas y las conversaciones se guardan en el navegador de cada persona. El repositorio solo comparte el código. No subas credenciales, exportaciones ni datos de clientes.
