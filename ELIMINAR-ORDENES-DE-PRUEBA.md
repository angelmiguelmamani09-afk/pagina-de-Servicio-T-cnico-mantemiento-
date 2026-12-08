# Eliminación segura de órdenes de prueba

El panel administrativo incorpora la acción **Eliminar prueba** en la lista de órdenes y en el detalle.

- La acción solicita escribir el código exacto de la orden para confirmar.
- Solo está disponible para el rol ADMINISTRADOR.
- El servidor bloquea la eliminación de órdenes entregadas, con pagos, con garantía, con repuestos utilizados o vinculadas a una solicitud de cliente.
- Cuando se permite, se eliminan en una transacción la orden, sus diagnósticos, historial de estados y presupuesto sin pagos.
- No elimina el cliente ni el equipo asociado.

La eliminación es definitiva. Se recomienda utilizarla únicamente para registros creados durante pruebas.
