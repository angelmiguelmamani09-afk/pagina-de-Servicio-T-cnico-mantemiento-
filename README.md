# TecnoFix Integral

Sistema local de gestión para el servicio técnico TecnoFix. Incluye el sitio público, el panel administrativo, el panel del técnico y el backend con PostgreSQL y Prisma.

## Antes de iniciar

- Windows con Node.js instalado.
- PostgreSQL 16 instalado y en ejecución.
- La base de datos `tecnofix_db` existente o una base preparada para este proyecto.
- El archivo `.env` propio de la instalación. No se incluye por seguridad.

## Inicio rápido

Consulta `INICIO-RAPIDO.md` y sigue los pasos en orden. Es importante ejecutar `npm ci` antes de usar `npx prisma`; así se utiliza Prisma 6.19.3, fijado en `package-lock.json`, y no se descarga otra versión.

## Direcciones locales

- Sitio público: `http://localhost:3000/`
- Panel administrativo: `http://localhost:3000/panel.html`
- Panel del técnico: `http://localhost:3000/tecnico.html`
- Estado del backend: `http://localhost:3000/api/health`
- Conexión con base de datos: `http://localhost:3000/api/health/ready`

## Flujo operativo acordado (opción C)

1. Administración recibe el equipo, registra cliente/equipo y asigna técnico.
2. El técnico registra diagnóstico, pruebas, recomendación y costo sugerido de mano de obra y repuestos.
3. Administración revisa el diagnóstico, ajusta el presupuesto definitivo y registra la respuesta del cliente.
4. Con el presupuesto aprobado, el técnico realiza la reparación y las pruebas.
5. El técnico marca el equipo como listo para entregar.
6. Administración registra el cobro y confirma la entrega.

El técnico no cobra ni registra la entrega. La administración controla presupuesto, pagos y entrega.

## Seguridad de datos

- No ejecutar `prisma migrate reset`.
- No borrar la carpeta de datos de PostgreSQL.
- No compartir el archivo `.env` ni contraseñas.
- Antes de actualizar una base de datos con información real, realizar una copia de seguridad.

## Nota sobre validación

La sintaxis de los archivos JavaScript del backend y del panel fue revisada. La conexión real a PostgreSQL, el comportamiento en navegador y el flujo completo deben probarse en la computadora donde se ejecutará TecnoFix.
