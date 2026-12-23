# GestAI · Aplicación de gestión interna del dueño de la tienda. Los clientes finales no acceden.

La demo local de Moda Centro usa datos ficticios. El dueño registra una venta ya realizada fuera de GestAI con cantidad y cliente. Cada venta descuenta existencias y genera un pedido pendiente con número fijo. La aplicación no procesa cobros.

Abre `Iniciar.cmd` o usa Node.js 22 o superior con `node server.cjs` y entra en http://127.0.0.1:4173/. Los cambios se guardan en el navegador. Usa siempre la misma dirección. En Inicio, **Restablecer datos demo** solicita confirmación y recupera Moda Centro.

Ejecuta `node test.cjs` desde la raíz. Consulta [PROYECTO.md](PROYECTO.md) para conocer el alcance y las pruebas. No guardes credenciales ni datos reales.
