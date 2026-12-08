import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { prisma } from '../../config/database.js';
import { getSupabaseStorage } from '../../config/supabase.js';

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const ok = (res, data, message = 'Operación realizada correctamente', status = 200) => res.status(status).json({ success: true, message, data });
const money = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const codigo = (prefix) => `${prefix}-${new Date().getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;

async function getOrderAccess(orderId, user, tx = prisma) {
  const order = await tx.ordenTrabajo.findUnique({ where: { id: orderId }, include: { cliente: { select: { usuarioId: true } }, presupuesto: true, pagos: true } });
  if (!order) return { error: 'Orden no encontrada', status: 404 };
  if (user.rol.nombre === 'TECNICO' && order.tecnicoId !== user.id) return { error: 'No tienes asignada esta orden', status: 403 };
  if (user.rol.nombre === 'CLIENTE' && order.cliente.usuarioId !== user.id) return { error: 'No tienes acceso a esta orden', status: 403 };
  return { order };
}

// Usuarios, técnicos y vinculación segura de cuentas de cliente.
export async function listUsers(req,res){
 const users=await prisma.usuario.findMany({select:{id:true,nombre:true,email:true,activo:true,creadoEn:true,rol:{select:{nombre:true}},cliente:{select:{id:true,nombres:true,apellidos:true}}},orderBy:{creadoEn:'desc'}}); return ok(res,{usuarios:users});
}
export async function createStaff(req,res){
 const {nombre,email,password,rol}=req.body||{};
 if(!nombre?.trim()||!/^\S+@\S+\.\S+$/.test(email||'')||typeof password!=='string'||password.length<12||!['TECNICO','ADMINISTRADOR'].includes(rol)) return fail(res,400,'Datos inválidos. La contraseña debe tener al menos 12 caracteres y el rol debe ser TECNICO o ADMINISTRADOR.');
 const role=await prisma.rolSistema.findUnique({where:{nombre:rol}}); if(!role) return fail(res,500,'Roles no inicializados. Ejecuta npm run admin:create para inicializarlos.');
 try { const user=await prisma.usuario.create({data:{nombre:nombre.trim(),email:email.toLowerCase().trim(),passwordHash:await bcrypt.hash(password,12),rolId:role.id},select:{id:true,nombre:true,email:true,activo:true,rol:{select:{nombre:true}}}}); return ok(res,{usuario:user},'Usuario creado',201); } catch(e){ if(e.code==='P2002') return fail(res,409,'El correo ya está registrado.'); throw e; }
}
export async function linkCustomerAccount(req,res){
 const {clienteId,nombre,email,password}=req.body||{};
 if(!clienteId||!nombre?.trim()||!/^\S+@\S+\.\S+$/.test(email||'')||typeof password!=='string'||password.length<12) return fail(res,400,'Completa clienteId, nombre, correo válido y contraseña de al menos 12 caracteres.');
 const role=await prisma.rolSistema.findUnique({where:{nombre:'CLIENTE'}}); if(!role) return fail(res,500,'Rol CLIENTE no inicializado.');
 try { const result=await prisma.$transaction(async tx=>{const c=await tx.cliente.findUnique({where:{id:clienteId}}); if(!c) return {error:[404,'Cliente no encontrado']}; if(c.usuarioId) return {error:[409,'El cliente ya tiene una cuenta vinculada']}; const u=await tx.usuario.create({data:{nombre:nombre.trim(),email:email.toLowerCase().trim(),passwordHash:await bcrypt.hash(password,12),rolId:role.id,}}).catch(async e=>{ if(e.code==='P2002') throw e; throw e; }); await tx.cliente.update({where:{id:c.id},data:{usuarioId:u.id}}); return {usuario:{id:u.id,nombre:u.nombre,email:u.email}}; }); if(result.error)return fail(res,...result.error); return ok(res,result,'Cuenta de cliente vinculada',201); } catch(e){if(e.code==='P2002')return fail(res,409,'El correo ya está registrado.');throw e;}
}
export async function setUserActive(req,res){const {activo}=req.body||{}; if(typeof activo!=='boolean')return fail(res,400,'activo debe ser booleano.'); if(req.params.id===req.user.id&&!activo)return fail(res,400,'No puedes desactivar tu propia cuenta.'); const u=await prisma.usuario.update({where:{id:req.params.id},data:{activo},select:{id:true,nombre:true,email:true,activo:true}}).catch(e=>e.code==='P2025'?null:Promise.reject(e)); return u?ok(res,{usuario:u}):fail(res,404,'Usuario no encontrado.');}

// Catálogo de servicios, categorías y productos.
export async function listCatalog(_req,res){const [servicios,productos,categorias]=await Promise.all([prisma.servicio.findMany({where:{activo:true},include:{categoria:true},orderBy:{nombre:'asc'}}),prisma.producto.findMany({where:{activo:true},select:{id:true,sku:true,nombre:true,descripcion:true,imagen:true,precioVenta:true,stock:true,stockMinimo:true,categoria:{select:{id:true,nombre:true}}},orderBy:{nombre:'asc'}}),prisma.categoria.findMany({orderBy:{nombre:'asc'}})]);return ok(res,{servicios,productos,categorias});}
export async function createCategory(req,res){const nombre=req.body?.nombre?.trim();if(!nombre)return fail(res,400,'El nombre es obligatorio.');try{return ok(res,{categoria:await prisma.categoria.create({data:{nombre}})},'Categoría creada',201)}catch(e){if(e.code==='P2002')return fail(res,409,'La categoría ya existe.');throw e}}
export async function createService(req,res){const {nombre,descripcion,categoriaId,precio,imagen}=req.body||{};const p=Number(precio);if(!nombre?.trim()||!Number.isFinite(p)||p<0)return fail(res,400,'Nombre y precio válido son obligatorios.');const s=await prisma.servicio.create({data:{nombre:nombre.trim(),descripcion:descripcion||null,imagen:imagen?.trim()||null,categoriaId:categoriaId||null,precio:p},include:{categoria:true}});return ok(res,{servicio:s},'Servicio creado',201)}
export async function createProduct(req,res){const {nombre,sku,descripcion,imagen,categoriaId,precioVenta,costo,stockMinimo}=req.body||{};const p=Number(precioVenta),min=Number(stockMinimo??0);if(!nombre?.trim()||!Number.isFinite(p)||p<0||(costo!=null&&(!Number.isFinite(Number(costo))||Number(costo)<0))||!Number.isInteger(min)||min<0)return fail(res,400,'Datos de producto inválidos.');try{const product=await prisma.producto.create({data:{nombre:nombre.trim(),sku:sku||null,descripcion:descripcion||null,imagen:imagen?.trim()||null,categoriaId:categoriaId||null,precioVenta:p,costo:costo==null?null:Number(costo),stockMinimo:min}});return ok(res,{producto:product},'Producto creado',201)}catch(e){if(e.code==='P2002')return fail(res,409,'El SKU ya está registrado.');throw e}}
export async function listProducts(_req,res){return ok(res,{productos:await prisma.producto.findMany({include:{categoria:true},orderBy:{nombre:'asc'}})})}
export async function uploadProductImage(req, res) {
  const body = req.body;

  if (!Buffer.isBuffer(body) || !body.length) {
    return fail(res, 400, 'Selecciona una imagen JPG, PNG o WEBP.');
  }

  const mime = String(req.headers['content-type'] || '').toLowerCase();

  const signatures = {
    'image/jpeg': body.length >= 3 && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff,
    'image/png': body.length >= 8 && body.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/webp': body.length >= 12 && body.toString('ascii', 0, 4) === 'RIFF' && body.toString('ascii', 8, 12) === 'WEBP'
  };

  if (!signatures[mime]) {
    return fail(res, 415, 'Formato de imagen no v\u00e1lido. Usa JPG, PNG o WEBP.');
  }

  const storage = getSupabaseStorage();

  if (!storage) {
    return fail(res, 503, 'La carga de im\u00e1genes no est\u00e1 configurada en el servidor.');
  }

  const product = await prisma.producto.findUnique({
    where: { id: req.params.id },
    select: { id: true }
  });

  if (!product) {
    return fail(res, 404, 'Producto no encontrado.');
  }

  const ext = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  }[mime];

  const filename = `producto-${randomBytes(16).toString('hex')}.${ext}`;
  const objectPath = `productos/${product.id}/${filename}`;
  const bucket = storage.client.storage.from(storage.bucket);

  const { error: uploadError } = await bucket.upload(objectPath, body, {
    contentType: mime,
    cacheControl: '3600',
    upsert: false
  });

  if (uploadError) {
    return fail(res, 502, 'No se pudo guardar la imagen en Supabase Storage.');
  }

  const { data: publicData } = bucket.getPublicUrl(objectPath);
  const imagen = publicData?.publicUrl;

  if (!imagen) {
    try {
      await bucket.remove([objectPath]);
    } catch {
      // La limpieza no debe ocultar el error principal.
    }
    return fail(res, 502, 'No se pudo obtener la URL p\u00fablica de la imagen.');
  }

  try {
    const updated = await prisma.producto.update({
      where: { id: product.id },
      data: { imagen },
      include: { categoria: true }
    });

    return ok(res, { producto: updated, imagen }, 'Imagen del producto guardada');
  } catch (error) {
    try {
      await bucket.remove([objectPath]);
    } catch {
      // La limpieza no debe ocultar el error original de PostgreSQL.
    }
    throw error;
  }
}

export async function updateProduct(req,res){
 const b=req.body||{},data={};
 if(b.nombre!==undefined){if(!b.nombre?.trim())return fail(res,400,'El nombre es obligatorio.');data.nombre=b.nombre.trim()}
 if(b.sku!==undefined)data.sku=b.sku?.trim()||null;
 if(b.descripcion!==undefined)data.descripcion=b.descripcion||null;
 if(b.imagen!==undefined)data.imagen=b.imagen?.trim()||null;
 if(b.categoriaId!==undefined)data.categoriaId=b.categoriaId||null;
 if(b.precioVenta!==undefined){const n=Number(b.precioVenta);if(!Number.isFinite(n)||n<0)return fail(res,400,'Precio inválido.');data.precioVenta=n}
 if(b.costo!==undefined){if(b.costo!==null&&(!Number.isFinite(Number(b.costo))||Number(b.costo)<0))return fail(res,400,'Costo inválido.');data.costo=b.costo===null||b.costo===''?null:Number(b.costo)}
 if(b.stockMinimo!==undefined){const n=Number(b.stockMinimo);if(!Number.isInteger(n)||n<0)return fail(res,400,'Stock mínimo inválido.');data.stockMinimo=n}
 if(b.activo!==undefined){if(typeof b.activo!=='boolean')return fail(res,400,'Estado inválido.');data.activo=b.activo}
 try{const producto=await prisma.producto.update({where:{id:req.params.id},data,include:{categoria:true}});return ok(res,{producto},'Producto actualizado')}catch(e){if(e.code==='P2025')return fail(res,404,'Producto no encontrado.');if(e.code==='P2002')return fail(res,409,'El SKU ya está registrado.');throw e}
}
export async function updateService(req,res){
 const b=req.body||{},data={};
 if(b.nombre!==undefined){if(!b.nombre?.trim())return fail(res,400,'El nombre es obligatorio.');data.nombre=b.nombre.trim()}
 if(b.descripcion!==undefined)data.descripcion=b.descripcion||null;
 if(b.imagen!==undefined)data.imagen=b.imagen?.trim()||null;
 if(b.categoriaId!==undefined)data.categoriaId=b.categoriaId||null;
 if(b.precio!==undefined){const n=Number(b.precio);if(!Number.isFinite(n)||n<0)return fail(res,400,'Precio inválido.');data.precio=n}
 if(b.activo!==undefined){if(typeof b.activo!=='boolean')return fail(res,400,'Estado inválido.');data.activo=b.activo}
 try{const servicio=await prisma.servicio.update({where:{id:req.params.id},data,include:{categoria:true}});return ok(res,{servicio},'Servicio actualizado')}catch(e){if(e.code==='P2025')return fail(res,404,'Servicio no encontrado.');throw e}
}


// Presupuestos: un presupuesto por orden, aprobación expresa del cliente.
export async function createBudget(req,res){const {ordenId,subtotal,descuento=0}=req.body||{};const sub=Number(subtotal),disc=Number(descuento);if(!ordenId||!Number.isFinite(sub)||!Number.isFinite(disc)||sub<0||disc<0||disc>sub)return fail(res,400,'Importes de presupuesto inválidos.');const result=await prisma.$transaction(async tx=>{const order=await tx.ordenTrabajo.findUnique({where:{id:ordenId},include:{presupuesto:true}});if(!order)return {error:[404,'Orden no encontrada.']};if(order.presupuesto&&!['RECHAZADO','VENCIDO'].includes(order.presupuesto.estado))return {error:[409,'La orden ya tiene un presupuesto activo o aprobado.']};if(!['EN_DIAGNOSTICO','PRESUPUESTO_PENDIENTE'].includes(order.estado))return {error:[409,'La orden no está en una etapa válida para presupuestar.']};const diagnostico=await tx.diagnostico.findFirst({where:{ordenId:order.id},orderBy:{creadoEn:'desc'}});if(!diagnostico)return {error:[409,'Primero el técnico debe registrar el diagnóstico y su costo sugerido.']};const budget=order.presupuesto?await tx.presupuesto.update({where:{id:order.presupuesto.id},data:{subtotal:money(sub),descuento:money(disc),total:money(sub-disc),estado:'ENVIADO',aprobadoEn:null}}):await tx.presupuesto.create({data:{ordenId,subtotal:money(sub),descuento:money(disc),total:money(sub-disc),estado:'ENVIADO'}});if(order.estado!=='PRESUPUESTO_PENDIENTE'){await tx.ordenTrabajo.update({where:{id:ordenId},data:{estado:'PRESUPUESTO_PENDIENTE'}});await tx.historialEstado.create({data:{ordenId,usuarioId:req.user.id,estadoAnterior:order.estado,estadoNuevo:'PRESUPUESTO_PENDIENTE',observacion:'Presupuesto elaborado y enviado al cliente'}});}if (order.clienteId) { const customer = await tx.cliente.findUnique({where:{id:order.clienteId},select:{usuarioId:true}}); if (customer?.usuarioId) await tx.notificacion.create({data:{usuarioId:customer.usuarioId,titulo:'Presupuesto disponible',mensaje:`Se generó un presupuesto para la orden ${order.codigo}.`}}); }return {presupuesto:budget};},{isolationLevel:'Serializable'});if(result.error)return fail(res,...result.error);return ok(res,result,'Presupuesto enviado al cliente',201)}
export async function decideBudget(req,res){const {decision}=req.body||{};if(!['APROBADO','RECHAZADO'].includes(decision))return fail(res,400,'La decisión debe ser APROBADO o RECHAZADO.');const b=await prisma.presupuesto.findUnique({where:{ordenId:req.params.ordenId},include:{orden:{include:{cliente:true,pagos:true}}}});if(!b)return fail(res,404,'Presupuesto no encontrado.');if(req.user.rol.nombre==='CLIENTE'&&b.orden.cliente.usuarioId!==req.user.id)return fail(res,403,'No tienes acceso a este presupuesto.');if(b.estado!=='ENVIADO')return fail(res,409,'El presupuesto ya fue resuelto o no está enviado.');if(decision==='RECHAZADO'&&b.orden.pagos.length>0)return fail(res,409,'No se puede rechazar un presupuesto con pagos registrados.');const updated=await prisma.$transaction(async tx=>{const p=await tx.presupuesto.update({where:{id:b.id},data:{estado:decision,aprobadoEn:decision==='APROBADO'?new Date():null}});await tx.ordenTrabajo.update({where:{id:b.ordenId},data:{estado:decision==='APROBADO'?'PRESUPUESTO_APROBADO':'EN_DIAGNOSTICO'}});await tx.historialEstado.create({data:{ordenId:b.ordenId,usuarioId:req.user.id,estadoAnterior:'PRESUPUESTO_PENDIENTE',estadoNuevo:decision==='APROBADO'?'PRESUPUESTO_APROBADO':'EN_DIAGNOSTICO',observacion:`Presupuesto ${decision.toLowerCase()}`}});return p});return ok(res,{presupuesto:updated})}

// Pagos parciales y saldo calculado a partir del presupuesto aprobado.
export async function listPayments(req,res){const a=await getOrderAccess(req.params.ordenId,req.user);if(a.error)return fail(res,a.status,a.error);const total=Number(a.order.presupuesto?.total||0),pagado=money(a.order.pagos.reduce((s,p)=>s+Number(p.monto),0));return ok(res,{pagos:a.order.pagos,saldo:{total,pagado,pendiente:money(Math.max(0,total-pagado))}})}
export async function addPayment(req,res){const {monto,metodo,referencia,observacion}=req.body||{};const amount=Number(monto);if(!Number.isFinite(amount)||amount<=0||!['EFECTIVO','TRANSFERENCIA','QR','OTRO'].includes(metodo))return fail(res,400,'Monto o método de pago inválido.');const result=await prisma.$transaction(async tx=>{const o=await tx.ordenTrabajo.findUnique({where:{id:req.params.ordenId},include:{presupuesto:true,pagos:true}});if(!o)return {error:[404,'Orden no encontrada.']};if(!o.presupuesto||o.presupuesto.estado!=='APROBADO')return {error:[409,'Se necesita un presupuesto aprobado antes de registrar pagos.']};const paid=o.pagos.reduce((s,p)=>s+Number(p.monto),0),balance=money(Number(o.presupuesto.total)-paid);if(amount>balance+0.001)return {error:[409,`El pago supera el saldo pendiente de Bs ${balance.toFixed(2)}.`]};const payment=await tx.pago.create({data:{ordenId:o.id,monto:money(amount),metodo,referencia:referencia||null,observacion:observacion||null,registradoPor:req.user.id}});const sum=money(paid+amount);return {pago:payment,saldo:{total:Number(o.presupuesto.total),pagado:sum,pendiente:money(Number(o.presupuesto.total)-sum)}}},{isolationLevel:'Serializable'});if(result.error)return fail(res,...result.error);return ok(res,result,'Pago registrado',201)}

// Inventario con movimientos atómicos y repuestos vinculados a órdenes.
export async function moveStock(req,res){const {productoId,tipo,cantidad,motivo}=req.body||{};const qty=Number(cantidad);if(!productoId||!['ENTRADA','SALIDA','AJUSTE'].includes(tipo)||!Number.isInteger(qty)||qty<0||(tipo!=='AJUSTE'&&qty===0)||!motivo?.trim())return fail(res,400,'Movimiento de inventario inválido.');const result=await prisma.$transaction(async tx=>{const p=await tx.producto.findUnique({where:{id:productoId}});if(!p)return {error:[404,'Producto no encontrado.']};const stock=tipo==='ENTRADA'?p.stock+qty:tipo==='SALIDA'?p.stock-qty:qty;if(stock<0)return {error:[409,'Stock insuficiente.']};const updated=await tx.producto.update({where:{id:p.id},data:{stock}});const movement=await tx.movimientoInventario.create({data:{productoId,tipo,cantidad:qty,motivo:motivo.trim(),usuarioId:req.user.id}});return {producto:updated,movimiento:movement}},{isolationLevel:'Serializable'});if(result.error)return fail(res,...result.error);return ok(res,result,'Inventario actualizado',201)}
export async function usePart(req,res){const {productoId,cantidad}=req.body||{};const qty=Number(cantidad);if(!productoId||!Number.isInteger(qty)||qty<1)return fail(res,400,'Producto y cantidad válidos son obligatorios.');const result=await prisma.$transaction(async tx=>{const access=await getOrderAccess(req.params.ordenId,req.user,tx);if(access.error)return {error:[access.status,access.error]};if(!['EN_REPARACION','EN_PRUEBAS'].includes(access.order.estado))return {error:[409,'La orden debe estar en reparación o pruebas.']};const p=await tx.producto.findUnique({where:{id:productoId}});if(!p||!p.activo)return {error:[404,'Producto no disponible.']};if(p.stock<qty)return {error:[409,'Stock insuficiente.']};await tx.producto.update({where:{id:p.id},data:{stock:{decrement:qty}}});await tx.movimientoInventario.create({data:{productoId,tipo:'SALIDA',cantidad:qty,motivo:`Consumo en orden ${access.order.codigo}`,usuarioId:req.user.id}});const part=await tx.repuestoUtilizado.create({data:{ordenId:access.order.id,productoId,cantidad:qty,precioUnitario:p.precioVenta}});return {repuesto:part,stockRestante:p.stock-qty}},{isolationLevel:'Serializable'});if(result.error)return fail(res,...result.error);return ok(res,result,'Repuesto registrado y stock descontado',201)}

// Garantías: se generan para órdenes entregadas y no se duplican.
export async function createWarranty(req,res){const {ordenId,condiciones,dias=30}=req.body||{};const days=Number(dias);if(!ordenId||!condiciones?.trim()||!Number.isInteger(days)||days<1||days>365)return fail(res,400,'Datos de garantía inválidos (1 a 365 días).');const order=await prisma.ordenTrabajo.findUnique({where:{id:ordenId}});if(!order)return fail(res,404,'Orden no encontrada.');if(order.estado!=='ENTREGADO')return fail(res,409,'La garantía solo se puede emitir después de entregar el equipo.');const inicio=new Date(),fin=new Date(inicio.getTime()+days*86400000);try{const warranty=await prisma.garantia.create({data:{ordenId,codigo:codigo('GAR'),condiciones:condiciones.trim(),inicio,fin}});return ok(res,{garantia:warranty},'Garantía emitida',201)}catch(e){if(e.code==='P2002')return fail(res,409,'Esta orden ya tiene una garantía.');throw e}}
export async function getWarranty(req,res){const w=await prisma.garantia.findUnique({where:{ordenId:req.params.ordenId},include:{orden:{include:{cliente:true}}}});if(!w)return fail(res,404,'Garantía no encontrada.');if(req.user.rol.nombre==='CLIENTE'&&w.orden.cliente.usuarioId!==req.user.id)return fail(res,403,'No tienes acceso a esta garantía.');return ok(res,{garantia:w})}

// Notificaciones privadas.
export async function listNotifications(req,res){const rows=await prisma.notificacion.findMany({where:{usuarioId:req.user.id},orderBy:{creadoEn:'desc'},take:100});return ok(res,{notificaciones:rows,total:rows.length})}
export async function readNotification(req,res){const n=await prisma.notificacion.updateMany({where:{id:req.params.id,usuarioId:req.user.id},data:{leida:true}});return n.count?ok(res,{id:req.params.id,leida:true}):fail(res,404,'Notificación no encontrada.')}
export async function notifyUser(req,res){const {usuarioId,titulo,mensaje}=req.body||{};if(!usuarioId||!titulo?.trim()||!mensaje?.trim())return fail(res,400,'usuarioId, título y mensaje son obligatorios.');const n=await prisma.notificacion.create({data:{usuarioId,titulo:titulo.trim(),mensaje:mensaje.trim()}});return ok(res,{notificacion:n},'Notificación creada',201)}

// Opiniones públicas moderadas.
export async function createOpinion(req,res){const {nombreVisible,puntuacion,comentario}=req.body||{};const score=Number(puntuacion);if(!nombreVisible?.trim()||!Number.isInteger(score)||score<1||score>5||comentario?.length>1500)return fail(res,400,'Nombre y puntuación de 1 a 5 son obligatorios.');const opinion=await prisma.opinion.create({data:{nombreVisible:nombreVisible.trim(),puntuacion:score,comentario:comentario?.trim()||null}});return ok(res,{opinion:{id:opinion.id,nombreVisible:opinion.nombreVisible,puntuacion:opinion.puntuacion}},'Opinión recibida y pendiente de moderación',201)}
export async function publicOpinions(_req,res){return ok(res,{opiniones:await prisma.opinion.findMany({where:{aprobada:true},select:{id:true,nombreVisible:true,puntuacion:true,comentario:true,creadoEn:true},orderBy:{creadoEn:'desc'},take:50})})}
export async function moderateOpinions(req,res){const {aprobada}=req.body||{};if(typeof aprobada!=='boolean')return fail(res,400,'aprobada debe ser booleano.');const o=await prisma.opinion.update({where:{id:req.params.id},data:{aprobada}}).catch(e=>e.code==='P2025'?null:Promise.reject(e));return o?ok(res,{opinion:o}):fail(res,404,'Opinión no encontrada.')}

// Indicadores administrativos.
export async function reportDashboard(_req,res){const [clientes,usuarios,ordenes,productos,opiniones,estados,pagos,ultimas]=await Promise.all([prisma.cliente.count(),prisma.usuario.count(),prisma.ordenTrabajo.count(),prisma.producto.count(),prisma.opinion.count({where:{aprobada:true}}),prisma.ordenTrabajo.groupBy({by:['estado'],_count:{_all:true}}),prisma.pago.aggregate({_sum:{monto:true},_count:{_all:true}}),prisma.ordenTrabajo.findMany({take:8,orderBy:{fechaRecepcion:'desc'},select:{id:true,codigo:true,estado:true,fechaRecepcion:true,cliente:{select:{nombres:true,apellidos:true}}}})]);return ok(res,{resumen:{clientes,usuarios,ordenes,productos,opinionesAprobadas:opiniones,totalCobrado:money(pagos._sum.monto||0),cantidadPagos:pagos._count._all},ordenesPorEstado:estados.map(x=>({estado:x.estado,cantidad:x._count._all})),ultimasOrdenes:ultimas})}


export async function createPublicRequest(req,res){
 const {nombre,email,telefono,servicio,fecha,notas,equipoTipo,cantidad}=req.body||{};
 if(!nombre?.trim()||!/^\S+@\S+\.\S+$/.test(email||'')||!telefono||!/^\d{7,8}$/.test(telefono)||!servicio?.trim()||!fecha||!notas?.trim()) return fail(res,400,'Completa nombre, correo, teléfono, servicio, fecha y detalle de la falla.');
 const date=new Date(`${fecha}T12:00:00`); if(Number.isNaN(date.getTime())||date<new Date(new Date().toDateString())) return fail(res,400,'La fecha solicitada no es válida.');
 const parts=nombre.trim().split(/\s+/), nombres=parts.shift(), apellidos=parts.join(' ')||'Sin apellido';
 const result=await prisma.$transaction(async tx=>{
  const normalizedEmail=email.toLowerCase().trim();
  let customer=await tx.cliente.findFirst({where:{email:normalizedEmail,telefono}});
  if(!customer){const conflict=await tx.cliente.findFirst({where:{OR:[{email:normalizedEmail},{telefono}]}});if(conflict)return {error:[409,'El correo o teléfono ya está asociado a otro registro. Contacta al taller para verificar tus datos.']};customer=await tx.cliente.create({data:{nombres,apellidos,telefono,email:normalizedEmail}})}
  const service=await tx.servicio.findFirst({where:{nombre:{equals:servicio.trim(),mode:'insensitive'},activo:true}});
  const request=await tx.solicitud.create({data:{codigo:codigo('SOL'),clienteId:customer.id,servicioId:service?.id||null,equipoTipo:equipoTipo||'Equipo informático',descripcion:`${notas.trim()}\nCantidad de equipos: ${Math.max(1,Math.min(100,Number(cantidad)||1))}`,fechaPreferida:date}});
  return {codigo:request.codigo,estado:request.estado,cliente:{nombres:customer.nombres,apellidos:customer.apellidos}};
 });
 if(result.error)return fail(res,...result.error);
 return ok(res,{solicitud:result},'Solicitud recibida correctamente',201);
}

// Seguimiento público con código y teléfono; solo datos no sensibles.
export async function publicTracking(req,res){const {codigo:code,telefono}=req.query;if(typeof code!=='string'||typeof telefono!=='string'||telefono.length<6)return fail(res,400,'Indica el código de orden y el teléfono registrado.');const o=await prisma.ordenTrabajo.findFirst({where:{codigo:code.trim().toUpperCase(),cliente:{telefono:telefono.trim()}},select:{codigo:true,estado:true,fechaRecepcion:true,fechaEntrega:true,equipo:{select:{tipo:true,marca:true,modelo:true}},historial:{select:{estadoNuevo:true,creadoEn:true},orderBy:{creadoEn:'asc'}}}});return o?ok(res,{orden:o}):fail(res,404,'No se encontró una orden con esos datos.')}
