-- Adds an optional image to public catalog services and products.
ALTER TABLE "Servicio" ADD COLUMN "imagen" TEXT;
ALTER TABLE "Producto" ADD COLUMN "imagen" TEXT;
