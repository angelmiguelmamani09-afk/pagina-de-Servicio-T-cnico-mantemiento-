# Catálogo centralizado y fotos de productos

## Qué cambia
- La página pública obtiene servicios y productos desde PostgreSQL (`/api/gestion/catalogo`).
- Los 7 servicios y 12 productos que estaban en el catálogo estático se pueden importar una sola vez.
- El importador es idempotente: si ya existe un servicio/producto con el mismo nombre, lo omite y no cambia su precio, imagen ni stock.
- Los productos nuevos se crean con stock 0 para que el administrador registre las existencias reales.
- El administrador puede elegir una imagen JPG, PNG o WEBP desde su computadora (máximo 5 MB). La imagen se guarda en `public/uploads/catalogo` y se vincula al producto.

## Pasos en Windows
1. Detén el servidor con `Ctrl + C`.
2. En PowerShell, dentro de `TecnoFix_Integral_Inicial`, ejecuta: `npm run catalog:import`.
3. Cuando termine correctamente, ejecuta `npm run dev`.
4. Inicia sesión como administrador y abre **Más herramientas → Inventario**.
5. Ya aparecerán los productos importados. Para agregar otro, pulsa **Nuevo producto** y selecciona una foto desde tu computadora.
6. Recarga la página pública para ver el catálogo actualizado.

## Importante
- El importador conserva los productos que ya existan en la base de datos; no actualiza sus datos.
- Las existencias de los productos nuevos importados quedan en cero. Registra las cantidades reales con **Movimiento** → **Entrada**.
- Los servicios no manejan stock.
- Las fotos cargadas quedan dentro de `public/uploads/catalogo`; incluye esa carpeta en tus copias de seguridad.
- Formatos admitidos: JPG, PNG y WEBP. SVG no se admite en las cargas para evitar archivos activos.
