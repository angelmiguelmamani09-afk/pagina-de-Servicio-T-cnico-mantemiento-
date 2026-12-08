const contenedor = document.querySelector('#lista-productos');

function imagenSegura(valor) {
  const src = String(valor || '').trim();
  if (/^(https?:\/\/|\/|img\/|uploads\/)/i.test(src)) return src;
  return 'taller.jpg';
}
function crearTarjeta(producto) {
  const articulo = document.createElement('article');
  articulo.className = 'tarjeta' + (producto.disponible ? '' : ' agotado');
  articulo.dataset.nombre = producto.nombre;
  const marco = document.createElement('div'); marco.className = 'tarjeta-img-contenedor';
  const img = document.createElement('img'); img.className = 'tarjeta-img'; img.src = imagenSegura(producto.imagen); img.alt = producto.nombre; img.loading = 'lazy';
  img.addEventListener('error', () => { img.src = 'taller.jpg'; }, { once: true });
  const badge = document.createElement('span'); badge.className = 'tarjeta-badge'; badge.textContent = producto.categoriaNombre || producto.categoria;
  marco.append(img, badge);
  const h = document.createElement('h3'); h.textContent = producto.nombre;
  const desc = document.createElement('p'); desc.className = 'descripcion-producto'; desc.textContent = producto.descripcion || '';
  const precio = document.createElement('p'); precio.className = 'precio'; precio.textContent = `Bs ${producto.precio.toFixed(2)}`;
  const stock = document.createElement('p'); stock.className = 'stock';
  stock.textContent = producto.tipo === 'servicio' ? 'Servicio disponible' : (producto.disponible ? `${producto.stock} en stock` : 'Agotado');
  articulo.append(marco, h); if (producto.descripcion) articulo.append(desc); articulo.append(precio, stock);
  return articulo;
}
function render(lista) {
  if (!contenedor) return;
  contenedor.replaceChildren();
  lista.forEach(p => contenedor.append(crearTarjeta(p)));
  if (!lista.length) { const p=document.createElement('p'); p.textContent='Todavía no hay servicios o productos publicados.'; contenedor.append(p); }
}
function actualizarSelectServicios() {
  const select = document.querySelector('#servicio'); if (!select) return;
  const anterior = select.value; select.replaceChildren();
  const inicial = document.createElement('option'); inicial.value=''; inicial.textContent='Elige uno'; select.append(inicial);
  productos.filter(p => p.tipo === 'servicio' && p.disponible).forEach(p => {
    const op=document.createElement('option'); op.value=p.nombre.toLowerCase(); op.textContent=`${p.nombre} (Bs ${p.precio.toFixed(2)})`; select.append(op);
  });
  if ([...select.options].some(o => o.value === anterior)) select.value = anterior;
}
function actualizarTablaPrecios() {
  const tbody=document.querySelector('#tabla-servicios-publicos'); if (!tbody) return;
  tbody.replaceChildren();
  productos.filter(p=>p.tipo==='servicio' && p.disponible).forEach(p=>{
    const tr=document.createElement('tr');
    [p.nombre, `Bs ${p.precio.toFixed(2)}`, 'Consultar disponibilidad'].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td)});
    tbody.append(tr);
  });
  if (!tbody.children.length) { const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=3;td.textContent='No hay servicios publicados.';tr.append(td);tbody.append(tr); }
}
function pintarCatalogo() { render(productos); actualizarSelectServicios(); actualizarTablaPrecios(); }
document.addEventListener('catalogo:cargado', pintarCatalogo);
if (catalogoCargado) pintarCatalogo();
