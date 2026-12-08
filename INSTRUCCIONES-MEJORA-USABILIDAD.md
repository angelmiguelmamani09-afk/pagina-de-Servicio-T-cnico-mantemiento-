# TecnoFix Integral — mejora de uso del administrador

## Cambios aplicados en esta versión

1. **Crear orden desde una sola pantalla**
   - Permite elegir un cliente existente o registrar uno nuevo dentro del formulario.
   - Permite elegir un equipo del cliente o registrar uno nuevo sin salir del formulario.
   - Filtra los equipos según el cliente seleccionado.
   - Permite asignar técnico o dejar la orden sin asignar.
   - Mantiene accesorios y observaciones como campos de texto libre.
   - Evita obligar a salir a las secciones Clientes y Equipos para cada alta nueva.

2. **Cobrar y entregar en un mismo flujo**
   - Al marcarse una orden como `LISTO_PARA_ENTREGA`, el administrador usa **Cobrar y entregar**.
   - El panel consulta el presupuesto y los pagos registrados.
   - Muestra el saldo pendiente y propone cobrar exactamente ese importe.
   - Permite elegir efectivo, QR, transferencia u otro medio.
   - Solicita quién recibe el equipo y permite anotar CI y observaciones.
   - Registra el pago pendiente y luego solicita al backend confirmar la entrega.
   - Si ya está pagada, no obliga a registrar un segundo pago.
   - Se mantienen las validaciones del backend: presupuesto aprobado y pago completo antes de entregar.

3. **Corrección del detalle de órdenes**
   - Se corrigió el nombre de la variable que impedía representar los botones de acciones de una orden.

## Instalación segura

- Haz una copia de la carpeta actual antes de reemplazar archivos.
- Esta distribución no incluye `.env` ni `node_modules`.
- Conserva el `.env` de tu instalación local; no lo compartas.
- Si pruebas esta versión en otra carpeta, copia tu `.env` local a la raíz de la nueva carpeta.
- Ejecuta `npm install` si la carpeta no tiene dependencias instaladas.
- No ejecutes `prisma migrate reset` ni borres la base de datos.

## Verificación

Se comprobó la sintaxis del JavaScript embebido en `public/panel.html` con `node --check`.
La validación de esta entrega es estática; todavía debe probarse en el navegador conectado a tu PostgreSQL local con una orden de prueba.
