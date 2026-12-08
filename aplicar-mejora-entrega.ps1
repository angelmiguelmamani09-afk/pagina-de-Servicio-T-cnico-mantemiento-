$ErrorActionPreference = 'Stop'

$root = (Get-Location).Path
$controllerPath = Join-Path $root 'backend\src\modules\ordenes\ordenes.controller.js'
$panelPath = Join-Path $root 'public\panel.html'
$technicianPath = Join-Path $root 'public\tecnico.html'

foreach ($path in @($controllerPath, $panelPath, $technicianPath)) {
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        throw "No se encontró el archivo requerido: $path. Ejecuta este script desde la carpeta TecnoFix_Integral_Inicial."
    }
}

$controller = [System.IO.File]::ReadAllText($controllerPath)
$panel = [System.IO.File]::ReadAllText($panelPath)
$technician = [System.IO.File]::ReadAllText($technicianPath)

function Replace-ExactlyOnce {
    param([string]$Content, [string]$Old, [string]$New, [string]$Description)
    $count = ([regex]::Matches($Content, [regex]::Escape($Old))).Count
    if ($count -ne 1) {
        throw "No se pudo aplicar '$Description': se esperaba una coincidencia exacta y se encontraron $count. No se modificó ningún archivo."
    }
    return $Content.Replace($Old, $New)
}

# 1. El técnico no puede registrar la entrega final.
$old = @'
      if (esTecnico && estado === "CANCELADO") {
'@
$new = @'
      if (esTecnico && estado === "ENTREGADO") {
        return { error: "ENTREGA_NO_PERMITIDA" };
      }

      if (esTecnico && estado === "CANCELADO") {
'@
$controller = Replace-ExactlyOnce $controller $old $new 'Restringir entrega al administrador'

$old = @'
      if (estado === "ENTREGADO") {
        const finanzas = await tx.ordenTrabajo.findUnique({
'@
$new = @'
      if (estado === "ENTREGADO") {
        if (!observacion?.trim() || !observacion.includes("Recibido por:")) {
          return { error: "DATOS_ENTREGA_REQUERIDOS" };
        }

        const finanzas = await tx.ordenTrabajo.findUnique({
'@
$controller = Replace-ExactlyOnce $controller $old $new 'Exigir datos de la persona que recibe'

$old = @'
      CANCELACION_NO_PERMITIDA: [403, "Solo el administrador puede cancelar una orden"],
'@
$new = @'
      CANCELACION_NO_PERMITIDA: [403, "Solo el administrador puede cancelar una orden"],
      ENTREGA_NO_PERMITIDA: [403, "Solo el administrador puede registrar la entrega al cliente"],
      DATOS_ENTREGA_REQUERIDOS: [400, "Indica quién recibió el equipo antes de confirmar la entrega"],
'@
$controller = Replace-ExactlyOnce $controller $old $new 'Mensajes de validación de entrega'

# 2. Botón visible en las órdenes listas para entrega.
$old = '<button class="btn mini soft" onclick="orderDetail(''${o.id}'')">Gestionar</button><button class="btn mini outline" onclick="changeStatus(''${o.id}'')">Estado</button>'
$new = @'
<button class="btn mini soft" onclick="orderDetail('${o.id}')">Gestionar</button>${o.estado==='LISTO_PARA_ENTREGA'?`<button class="btn mini primary" onclick="registerDelivery('${o.id}')">Registrar entrega</button>`:''}<button class="btn mini outline" onclick="changeStatus('${o.id}')">Estado</button>
'@
$new = $new.TrimEnd("`r", "`n")
$panel = Replace-ExactlyOnce $panel $old $new 'Agregar botón Registrar entrega'

# 3. Formulario de entrega: receptor, CI y observaciones.
$deliveryFunction = @'
function registerDelivery(id){
  const o=cache.ordenes.find(x=>x.id===id);
  if(!o)return;
  if(o.estado!=='LISTO_PARA_ENTREGA')return toast('La orden debe estar lista para entrega.');
  openForm('Registrar entrega · '+o.codigo,[
    {name:'recibidoPor',label:'Nombre de quien recibe el equipo',required:true},
    {name:'documentoRecibe',label:'CI de quien recibe'},
    {name:'observacion',label:'Observaciones de la entrega',type:'textarea'}
  ],'Confirmar entrega',async d=>{
    const partes=['Entrega registrada por administración. Recibido por: '+d.recibidoPor.trim()];
    if(d.documentoRecibe?.trim())partes.push('CI: '+d.documentoRecibe.trim());
    if(d.observacion?.trim())partes.push('Observaciones: '+d.observacion.trim());
    await patch(`/api/ordenes/${id}/estado`,{estado:'ENTREGADO',observacion:partes.join(' | ')});
    await go('ordenes');
  });
}
'@
$old = @'
async function orderDetail(id){
'@
$new = $deliveryFunction + "`r`n" + $old
$panel = Replace-ExactlyOnce $panel $old $new 'Agregar formulario de registro de entrega'

# 4. El portal técnico ya no ofrece ENTREGADO como transición.
$old = "LISTO_PARA_ENTREGA:['ENTREGADO','EN_REPARACION']"
$new = "LISTO_PARA_ENTREGA:['EN_REPARACION']"
$technician = Replace-ExactlyOnce $technician $old $new 'Retirar ENTREGADO de las acciones del técnico'

# Guardar copias de seguridad y escribir solo después de validar todos los cambios.
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item -LiteralPath $controllerPath -Destination "$controllerPath.bak-$stamp"
Copy-Item -LiteralPath $panelPath -Destination "$panelPath.bak-$stamp"
Copy-Item -LiteralPath $technicianPath -Destination "$technicianPath.bak-$stamp"

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($controllerPath, $controller, $utf8NoBom)
[System.IO.File]::WriteAllText($panelPath, $panel, $utf8NoBom)
[System.IO.File]::WriteAllText($technicianPath, $technician, $utf8NoBom)

Write-Host ''
Write-Host 'MEJORA DE ENTREGA APLICADA CORRECTAMENTE' -ForegroundColor Green
Write-Host '1. El técnico ya no puede marcar una orden como ENTREGADO.'
Write-Host '2. El técnico puede dejarla en LISTO_PARA_ENTREGA.'
Write-Host '3. El administrador verá Registrar entrega en las órdenes listas.'
Write-Host '4. Se guardará receptor, CI (si se introduce), observaciones, fecha y usuario administrativo en el historial.'
Write-Host '5. Se mantienen las validaciones existentes de presupuesto aprobado y saldo pagado.'
Write-Host ''
Write-Host "Copias de seguridad creadas con sufijo: .bak-$stamp"
Write-Host 'No se requiere migración de base de datos.'
