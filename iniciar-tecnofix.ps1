$ErrorActionPreference = 'Stop'

if (-not (Test-Path '.env')) {
  throw 'No se encontró .env. Copia el archivo .env de tu instalación y vuelve a ejecutar este script. No se creará una configuración ficticia.'
}

if (-not (Test-Path 'node_modules')) {
  npm ci
  if ($LASTEXITCODE -ne 0) { throw 'Falló npm ci. Revisa INICIO-RAPIDO.md, especialmente el aviso allow-scripts.' }
}

npx prisma -v
if ($LASTEXITCODE -ne 0) { throw 'No se pudo comprobar Prisma.' }

npm run db:generate
if ($LASTEXITCODE -ne 0) { throw 'Falló la generación de Prisma Client.' }

npm run db:deploy
if ($LASTEXITCODE -ne 0) { throw 'Falló la aplicación de migraciones pendientes.' }

npm run dev
