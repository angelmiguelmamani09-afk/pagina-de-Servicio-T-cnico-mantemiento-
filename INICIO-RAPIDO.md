# Inicio rápido de TecnoFix en Windows

Sigue los pasos en este orden. Ejecuta los comandos desde la carpeta que contiene `package.json`.

## 1. Configurar el archivo `.env`

Copia el `.env` de tu instalación anterior a esta carpeta. Debe contener la conexión a tu base de datos original y el secreto de sesión.

Si no tienes un `.env`, revisa `.env.example` como plantilla, pero no reemplaces ni sobrescribas el archivo de la instalación que ya funciona. Configura la conexión correcta antes de continuar.

## 2. Comprobar PostgreSQL

En PowerShell:

```powershell
Get-Service postgresql*
```

El servicio de PostgreSQL debe aparecer como `Running`.

## 3. Instalar exactamente las dependencias del proyecto

```powershell
npm ci
```

Este proyecto fija Prisma CLI y Prisma Client 6.19.3 en `package-lock.json`.

Si npm muestra el aviso `allow-scripts` y bloquea scripts de instalación, ejecuta el comando de revisión que indica npm:

```powershell
npm approve-scripts --allow-scripts-pending
```

Revisa y autoriza únicamente los scripts de los paquetes requeridos por este proyecto (`@prisma/client`, `@prisma/engines`, `prisma`, `bcrypt` y `esbuild`) si aparecen en la lista. Después ejecuta:

```powershell
npm rebuild
```

## 4. Verificar Prisma

```powershell
npx prisma -v
```

Debe mostrar Prisma CLI y Prisma Client versión `6.19.3`. Si aparece otra versión, detente y no ejecutes migraciones.

## 5. Generar el cliente y aplicar migraciones pendientes

```powershell
npm run db:generate
npm run db:deploy
```

`db:deploy` aplica únicamente las migraciones pendientes registradas en el proyecto. No restablece la base de datos.

## 6. Iniciar el sistema

```powershell
npm run dev
```

Deja esa ventana abierta mientras utilizas TecnoFix. Abre en el navegador:

- `http://localhost:3000/api/health`
- `http://localhost:3000/api/health/ready`
- `http://localhost:3000/panel.html`
- `http://localhost:3000/tecnico.html`

La dirección `/api/health/ready` debe indicar que la base de datos está conectada.

## Si algo falla

Copia el mensaje completo de PowerShell y compártelo sin incluir contraseñas, `DATABASE_URL` ni el contenido de `.env`.

No ejecutes `npm audit fix --force`, `prisma migrate reset` ni borres datos de PostgreSQL para intentar resolver un error de inicio.
