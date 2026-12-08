# TecnoFix Integral — Rediseño de flujo (3 de diciembre de 2026)

## Cambios de esta versión

### Administrador
- Inicio reorganizado alrededor de tareas diarias: recibir equipo, revisar órdenes, solicitudes y clientes.
- Indicadores operativos: por revisar, en proceso, listos para entregar y clientes.
- Cola de órdenes que requieren atención con acceso directo a la gestión de cada orden.
- Herramientas menos frecuentes agrupadas en “Más herramientas”; se mantienen accesibles y usan las mismas vistas existentes.
- Los botones y formularios existentes de clientes, equipos, asignaciones, presupuesto, pagos y entrega se conservan.

### Técnico
- Inicio con una indicación directa para continuar los trabajos asignados.
- Acceso principal a “Mis órdenes” y mantenimiento de las secciones existentes de detalle, diagnóstico, repuestos e historial.
- No se modificaron las rutas API ni las reglas de permisos/estados.

## Integridad y comprobaciones
- Se conservaron backend, esquema Prisma, migraciones, API y base de datos.
- Se conservaron copias previas de `panel.html` y `tecnico.html` en `respaldo-rediseño-20261203/`.
- `node --check` pasó para los scripts JavaScript embebidos de ambos HTML.
- La prueba visual y la prueba de operaciones conectadas a PostgreSQL deben realizarse en el equipo local.

## Instalación
1. Detén el servidor TecnoFix.
2. Extrae este ZIP en una carpeta nueva.
3. Entra en `TecnoFix_Integral_Inicial`.
4. Ejecuta `npm run dev` como lo haces normalmente.
5. Prueba `http://localhost:3000/panel.html` y `http://localhost:3000/tecnico.html`.

No ejecutes migraciones ni reemplaces tu carpeta anterior hasta terminar las pruebas. Mantén la versión anterior como respaldo.
