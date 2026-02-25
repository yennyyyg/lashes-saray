import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Missing DATABASE_URL in environment.");
}

// Pool de PG: en serverless es importante mantenerlo singleton.
const globalForPg = globalThis as unknown as { pgPool?: Pool; prisma?: PrismaClient };

const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: databaseUrl,
    // Supabase suele requerir SSL en algunos entornos; pooler normalmente funciona con SSL.
    ssl: { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== "production") globalForPg.pgPool = pool;

const adapter = new PrismaPg(pool);

export const prisma =
  globalForPg.prisma ??
  new PrismaClient({
    adapter,
    log: ["error", "warn"],
  });

if (process.env.NODE_ENV !== "production") globalForPg.prisma = prisma;