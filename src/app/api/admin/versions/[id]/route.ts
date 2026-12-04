import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { PortfolioDataSchema } from "@/lib/portfolio-schema";
import { sanitizePortfolioData } from "@/lib/sanitize";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const [version, settings] = await Promise.all([
    prisma.portfolioVersion.findUnique({
      where: { id },
      include: {
        resumeFile: { select: { id: true, originalName: true } },
      },
    }),
    prisma.siteSettings.findUnique({
      where: { id: "default" },
      include: {
        activePublishedVersion: {
          include: {
            resumeFile: { select: { id: true, originalName: true } },
          },
        },
      },
    }),
  ]);

  if (!version) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 });
  }

  return NextResponse.json({
    version,
    liveVersion: settings?.activePublishedVersion ?? null,
  });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const existing = await prisma.portfolioVersion.findUnique({ where: { id } });

  if (!existing) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 });
  }

  if (existing.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Published and archived versions are immutable. Create a new draft to edit." },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const parsed = PortfolioDataSchema.safeParse(body.data ?? body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid portfolio data",
        },
        { status: 400 }
      );
    }

    const sanitized = sanitizePortfolioData(parsed.data);

    const updated = await prisma.portfolioVersion.update({
      where: { id },
      data: {
        data: sanitized,
        note: typeof body.note === "string" ? body.note.slice(0, 200) : existing.note,
      },
    });

    return NextResponse.json({ version: updated });
  } catch (err) {
    console.error("Update draft error:", err);
    return NextResponse.json(
      { error: "Failed to save draft" },
      { status: 500 }
    );
  }
}
