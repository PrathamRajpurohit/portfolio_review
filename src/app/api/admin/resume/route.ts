import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";

export async function GET() {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const files = await prisma.resumeFile.findMany({
    orderBy: { uploadedAt: "desc" },
    take: 15,
    include: {
      versions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, versionNumber: true, status: true },
      },
    },
  });

  return NextResponse.json({ files });
}
