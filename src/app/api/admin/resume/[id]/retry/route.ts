import { NextRequest, NextResponse, after } from "next/server";
import { ParseStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { runResumeParseJob } from "@/lib/resume-parser/pipeline";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const { id } = await context.params;
  const resumeFile = await prisma.resumeFile.findUnique({ where: { id } });

  if (!resumeFile) {
    return NextResponse.json({ error: "Resume not found" }, { status: 404 });
  }

  await prisma.resumeFile.update({
    where: { id },
    data: { parseStatus: ParseStatus.UPLOADED, parseError: null },
  });

  after(async () => {
    await runResumeParseJob(id);
  });

  return NextResponse.json({ id, parseStatus: ParseStatus.UPLOADED });
}
