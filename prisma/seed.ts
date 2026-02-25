import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Missing DATABASE_URL in environment (.env).");
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({ adapter });

async function main() {
  const services = [
    {
      slug: "classic",
      name: "Classic",
      duration_min: 90,
      price: 180000,
      description: "Extensiones clásicas 1:1 para un look natural.",
      includes: ["Limpieza", "Aplicación 1:1", "Peinado final"],
      active: true,
    },
    {
      slug: "hybrid",
      name: "Hybrid",
      duration_min: 120,
      price: 220000,
      description: "Mezcla de clásico + volumen para un look más definido.",
      includes: ["Limpieza", "Mezcla classic/volume", "Peinado final"],
      active: true,
    },
    {
      slug: "volume",
      name: "Volume",
      duration_min: 150,
      price: 260000,
      description: "Volumen ligero a intenso para un look más lleno.",
      includes: ["Limpieza", "Fans de volumen", "Peinado final"],
      active: true,
    },
  ] as const;

  for (const s of services) {
    await prisma.service.upsert({
      where: { slug: s.slug },
      update: {
        name: s.name,
        duration_min: s.duration_min,
        price: s.price,
        description: s.description,
        includes: s.includes,
        active: s.active,
      },
      create: {
        slug: s.slug,
        name: s.name,
        duration_min: s.duration_min,
        price: s.price,
        description: s.description,
        includes: s.includes,
        active: s.active,
      },
    });
  }

  console.log("✅ Seed completado: servicios creados/actualizados.");
}

main()
  .catch((e) => {
    console.error("❌ Seed falló:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });