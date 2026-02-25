import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      duration_min: true,
      price: true,
      description: true,
      includes: true,
    },
  });

  const normalized = services.map((s) => ({
    ...s,
    includes: Array.isArray(s.includes) ? (s.includes as string[]) : [],
  }));

  return NextResponse.json(normalized);
}