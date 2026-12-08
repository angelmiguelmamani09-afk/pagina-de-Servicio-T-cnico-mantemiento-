import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const services = [
 ['Mantenimiento preventivo',100,'https://upload.wikimedia.org/wikipedia/commons/5/57/Computer_repair_in_progress.jpg'],
 ['Formateo e instalación',70,'https://upload.wikimedia.org/wikipedia/commons/7/7b/Debian_12_Graphical_Installer.png'],
 ['Diagnóstico especializado',50,'https://upload.wikimedia.org/wikipedia/commons/3/37/Laptop_Repair.jpg'],
 ['Eliminación de virus',60,'img/eliminacion-de-virus.svg'],
 ['Recuperación de datos',120,'img/recuperacion-de-datos.svg'],
 ['Instalación de repuestos',40,'img/instalacion-de-repuestos.svg'],
 ['Reparación de placa madre',150,'img/reparacion-de-placa-madre.svg']
];
const products = [
 ['Memoria RAM 8 GB',220,'Repuestos','https://upload.wikimedia.org/wikipedia/commons/f/f6/DDR4_Ram_IMGP5859_smial_wp.jpg'],
 ['Pasta térmica',25,'Repuestos','https://upload.wikimedia.org/wikipedia/commons/3/36/Thermal_compound_Applied.JPG'],
 ['Disco SSD 480 GB',350,'Accesorios','https://upload.wikimedia.org/wikipedia/commons/9/94/NVMe_SSd.jpg'],
 ['Mouse óptico',35,'Accesorios','https://upload.wikimedia.org/wikipedia/commons/c/ce/Computer_mouse_1.jpg'],
 ['Cable HDMI',20,'Accesorios','https://upload.wikimedia.org/wikipedia/commons/b/b0/HDMI-Kabel.jpg'],
 ['Teclado para laptop',90,'Repuestos','img/teclado-para-laptop.svg'],
 ['Cargador para laptop',130,'Repuestos','img/cargador-para-laptop.svg'],
 ['Batería para laptop',180,'Repuestos','img/bateria-para-laptop.svg'],
 ['Pantalla LED para laptop',450,'Repuestos','img/pantalla-led-para-laptop.svg'],
 ['Teclado USB',45,'Accesorios','img/teclado-usb.svg'],
 ['Pendrive 32 GB',40,'Accesorios','img/pendrive-32-gb.svg'],
 ['Cable de red 3 m',15,'Accesorios','img/cable-de-red-3-m.svg']
];
async function category(nombre){return prisma.categoria.upsert({where:{nombre},update:{},create:{nombre}})}
let serviciosCreados=0, serviciosExistentes=0, productosCreados=0, productosExistentes=0;
try {
 const catServicios=await category('Servicios');
 const catIds={Repuestos:(await category('Repuestos')).id,Accesorios:(await category('Accesorios')).id};
 for(const [nombre,precio,imagen] of services){
  const exists=await prisma.servicio.findFirst({where:{nombre}});
  if(exists){serviciosExistentes++;continue;}
  await prisma.servicio.create({data:{nombre,precio,imagen,categoriaId:catServicios.id,activo:true}});serviciosCreados++;
 }
 for(const [nombre,precio,categoria,imagen] of products){
  const exists=await prisma.producto.findFirst({where:{nombre}});
  if(exists){productosExistentes++;continue;}
  await prisma.producto.create({data:{nombre,precioVenta:precio,imagen,categoriaId:catIds[categoria],stock:0,stockMinimo:0,activo:true}});productosCreados++;
 }
 console.log('\nCatálogo público importado sin duplicar registros.');
 console.log(`Servicios: ${serviciosCreados} nuevos, ${serviciosExistentes} ya existentes.`);
 console.log(`Productos: ${productosCreados} nuevos, ${productosExistentes} ya existentes.`);
 console.log('Todas las existencias de productos nuevos quedaron en 0.');
} catch(error){console.error('No se pudo importar el catálogo:',error.message);process.exitCode=1;}
finally{await prisma.$disconnect();}
