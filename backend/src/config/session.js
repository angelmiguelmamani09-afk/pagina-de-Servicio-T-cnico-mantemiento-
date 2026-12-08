import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

// Load the Supabase root certificate.
const caPath = fileURLToPath(
  new URL("../../prisma/prod-ca-2021.crt", import.meta.url)
);

const ca = readFileSync(caPath, "utf8");

// Remove Prisma-specific SSL parameters before using node-postgres.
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

// Secure PostgreSQL connection for session storage.
export const sessionPool = new Pool({
  connectionString: sessionDatabaseUrl.toString(),
  ssl: {
    ca,
    rejectUnauthorized: true
  }
});

sessionPool.on("error", (error) => {
  console.error("Session pool error:", error);
});

// PostgreSQL adapter for express-session.
const PgSession = connectPgSimple(session);

const sessionStore = new PgSession({
  pool: sessionPool,
  tableName: "session",
  createTableIfMissing: true
});

// TecnoFix session configuration.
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