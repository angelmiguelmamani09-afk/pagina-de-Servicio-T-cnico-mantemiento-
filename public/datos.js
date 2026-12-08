// Catálogo público centralizado: PostgreSQL es la única fuente de productos y servicios.
let productos = [];
let catalogoCargado = false;

function normalizarCategoriaProducto(nombre) {
  const n = String(nombre || '').toLocaleLowerCase('es');
  if (n.includes('repuesto')) return 'repuestos';
  if (n.includes('accesorio')) return 'accesorios';
  if (n.includes('servicio')) return 'servicios';
  // Las categorías propias se muestran con su nombre; el filtro general las incluye.
  return 'accesorios';
}

async function cargarCatalogoPublico() {
  try {
    const respuesta = await fetch('/api/gestion/catalogo', { headers: { Accept: 'application/json' } });
    const json = await respuesta.json();
    if (!respuesta.ok || !json.success) throw new Error(json.message || 'No se pudo cargar el catálogo.');
    const data = json.data || {};
    const servicios = (data.servicios || []).map(s => ({
      id: s.id, tipo: 'servicio', nombre: s.nombre, descripcion: s.descripcion || '',
      precio: Number(s.precio || 0), categoria: 'servicios', categoriaNombre: s.categoria?.nombre || 'Servicios',
      stock: null, disponible: Boolean(s.activo), imagen: s.imagen || ''
    }));
    const articulos = (data.productos || []).map(p => ({
      id: p.id, tipo: 'producto', nombre: p.nombre, descripcion: p.descripcion || '',
      precio: Number(p.precioVenta || 0), categoria: normalizarCategoriaProducto(p.categoria?.nombre),
      categoriaNombre: p.categoria?.nombre || 'Productos', stock: Number(p.stock || 0),
      disponible: Number(p.stock || 0) > 0, imagen: p.imagen || ''
    }));
    productos = [...servicios, ...articulos];
    catalogoCargado = true;
    document.dispatchEvent(new CustomEvent('catalogo:cargado', { detail: { total: productos.length } }));
  } catch (error) {
    console.error('Catálogo TecnoFix:', error);
    const estado = document.querySelector('#resultado');
    if (estado) estado.textContent = 'No se pudo conectar con el catálogo. Recarga la página o inténtalo más tarde.';
    document.dispatchEvent(new CustomEvent('catalogo:error', { detail: { message: error.message } }));
  }
}

cargarCatalogoPublico();
