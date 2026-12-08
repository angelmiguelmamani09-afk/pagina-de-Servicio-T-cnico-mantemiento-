import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

// Certificado raíz de Supabase.
const caPath = fileURLToPath(
  new URL("../../prisma/prod-ca-2021.crt", import.meta.url)
);

const ca = readFileSync(caPath, "utf8");

// Preparar conexión PostgreSQL para las sesiones.
const sessionDatabaseUrl = new URL(env.databaseUrl);

for (const parameter of [
  "sslmode",
  "sslcert",
  "sslrootcert",
  "sslkey",
  "sslpassword",
  "sslaccept",
  "uselibpqcompat"
]) {
  sessionDatabaseUrl.searchParams.delete(parameter);
}

// Pool limitado para no agotar las conexiones de Supabase.
export const sessionPool = new Pool({
  connectionString: sessionDatabaseUrl.toString(),
  max: 2,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  ssl: {
    ca,
    rejectUnauthorized: true
  }
});

sessionPool.on("error", (error) => {
  console.error("Session pool error:", error);
});

// Almacenamiento PostgreSQL de sesiones.
const PgSession = connectPgSimple(session);

const sessionStore = new PgSession({
  pool: sessionPool,
  tableName: "session",
  createTableIfMissing: true
});

// Middleware de autenticación y sesiones.
export const sessionMiddleware = session({
  name: "tecnofix.sid",
  secret: env.sessionSecret,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000
  }
});
