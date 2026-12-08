# Nuevo flujo TecnoFix — Opción C

## Responsabilidades
- Técnico: registra el diagnóstico, las pruebas, la recomendación y el costo sugerido de mano de obra y repuestos.
- Administrador: revisa el diagnóstico, ajusta si corresponde el importe definitivo, envía el presupuesto y registra la aceptación del cliente.
- Técnico: solo puede iniciar reparación cuando el presupuesto está aprobado; luego registra pruebas y marca el equipo listo para entrega.
- Administrador: registra el cobro y la entrega.

## Cambios técnicos
- Se añadieron `costoManoObra` y `costoRepuestos` opcionales al modelo Diagnostico para conservar diagnósticos anteriores.
- La pantalla del técnico solicita ambos importes al guardar un diagnóstico nuevo.
- La pantalla administrativa muestra el diagnóstico y prellena el presupuesto con el costo sugerido, que el administrador puede modificar.
- El backend impide crear un presupuesto sin diagnóstico y elimina el paso directo de diagnóstico a reparación.
- No se eliminan órdenes, clientes, equipos, pagos ni registros existentes.

## Actualización de la base de datos
Ejecutar en la carpeta raíz del proyecto, con dependencias Prisma 6 instaladas:

```powershell
npx prisma migrate deploy --schema backend/prisma/schema.prisma
npm run db:generate
npm run dev
```

La migración solo agrega dos columnas decimales que aceptan NULL a `Diagnostico`; no reinicia ni borra datos.
