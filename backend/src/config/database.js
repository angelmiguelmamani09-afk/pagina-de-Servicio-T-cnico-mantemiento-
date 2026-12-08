import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

const databaseUrl = new URL(env.databaseUrl);

// Limitar conexiones de Prisma para Supabase.
databaseUrl.searchParams.set("connection_limit", "3");

export const prisma = new PrismaClient({
  datasourceUrl: databaseUrl.toString(),
  log: env.nodeEnv === "development"
    ? ["warn", "error"]
    : ["error"]
});
