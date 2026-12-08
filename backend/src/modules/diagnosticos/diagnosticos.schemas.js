import { z } from "zod";

export const crearDiagnosticoSchema = z.object({
    descripcionProblema: z.string()
        .trim()
        .min(10, "Describe el problema con al menos 10 caracteres")
        .max(3000),

    pruebasRealizadas: z.string()
        .trim()
        .max(3000)
        .optional(),

    recomendacion: z.string()
        .trim()
        .max(3000)
        .optional(),

    costoManoObra: z.coerce.number().finite().min(0).max(999999.99),
    costoRepuestos: z.coerce.number().finite().min(0).max(999999.99)
}).refine((data) => data.costoManoObra + data.costoRepuestos > 0, {
    message: "Indica un costo sugerido mayor a cero entre mano de obra y repuestos",
    path: ["costoManoObra"]
});

export const ordenIdSchema = z.string().cuid();