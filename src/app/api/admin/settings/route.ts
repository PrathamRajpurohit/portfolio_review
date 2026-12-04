import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/admin-auth";
import { SECTION_KEYS } from "@/lib/portfolio-schema";
import { sanitizeText, sanitizeUrl } from "@/lib/sanitize";

const SettingsUpdateSchema = z.object({
  accentColor: z.string().trim().min(1).max(32),
  theme: z.enum(["system", "light", "dark"]).optional().default("system"),
  profilePhotoUrl: z.string().trim().nullable().optional(),
  sectionOrder: z.array(z.enum(SECTION_KEYS)),
  sectionVisibility: z.record(z.enum(SECTION_KEYS), z.boolean()),
  socialLinks: z.array(
    z.object({
      label: z.string().trim().min(1),
      url: z.string().trim().min(1),
      platform: z.string().trim().optional(),
    })
  ),
  projectOverrides: z
    .record(
      z.string(),
      z.object({
        liveUrl: z.string().trim().optional(),
        screenshotUrl: z.string().trim().optional(),
      })
    )
    .optional(),
});

export async function GET() {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  const settings = await prisma.siteSettings.findUnique({
    where: { id: "default" },
  });

  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const { unauthorizedResponse } = await requireAdminSession();
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const body = await req.json();
    const parsed = SettingsUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings" },
        { status: 400 }
      );
    }

    const cleanSocialLinks = parsed.data.socialLinks
      .map((l) => ({
        label: sanitizeText(l.label),
        url: sanitizeUrl(l.url) ?? "",
        platform: l.platform ? sanitizeText(l.platform) : undefined,
      }))
      .filter((l) => l.label && l.url);

    const cleanPhotoUrl = sanitizeUrl(parsed.data.profilePhotoUrl);

    const updated = await prisma.siteSettings.update({
      where: { id: "default" },
      data: {
        accentColor: parsed.data.accentColor,
        theme: parsed.data.theme,
        profilePhotoUrl: cleanPhotoUrl,
        sectionOrder: parsed.data.sectionOrder,
        sectionVisibility: parsed.data.sectionVisibility,
        socialLinks: cleanSocialLinks,
        projectOverrides: parsed.data.projectOverrides ?? {},
      },
    });

    revalidateTag("portfolio", { expire: 0 });
    revalidatePath("/");

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
