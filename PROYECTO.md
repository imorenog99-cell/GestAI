# APP Gestión · Prototipo local
Abre Iniciar.cmd en Windows. Mantén abierta la consola mientras trabajas. Ctrl+C detiene el servidor. Si falta Node, instala Node.js LTS. Usa siempre el mismo navegador y dirección. Abrir app/index.html directamente sirve para explorar la interfaz, pero usa otro almacenamiento y no activa la PWA.

Solo datos ficticios. El almacenamiento del navegador puede borrarse. El selector de tiendas simula dos comercios y no restringe el acceso. Usa una pestaña. demo.html es la prueba anterior.

## Coordinación
Muse y ChatGPT pueden proponer cambios. Codex integra y prueba un cambio cada vez. Evita editar los mismos archivos a la vez. No compartas claves ni datos personales.

Prompt para cada propuesta
> Trabajamos en APP Gestión, una aplicación móvil y web para pequeñas tiendas de ropa. Tenemos un prototipo local con inventario por variante, venta unitaria, historial y asistente por reglas. Propón una sola mejora con el problema que resuelve, pasos del usuario, estados de error y tres pruebas de aceptación. Mantén el coste inicial en cero. Indica qué queda fuera.

## Verificación
Ejecuta node test.cjs desde la raíz para probar la lógica. En el navegador añade una talla, edita el precio, vende una unidad, recarga y comprueba el historial y la otra tienda.

## Próxima etapa
Validar móvil e instalación. Preparar Git, React y TypeScript. Antes de datos reales implementar autenticación, permisos por comercio en PostgreSQL, ventas transaccionales y copias recuperables. Integrar Meta en pruebas sin publicar credenciales.
