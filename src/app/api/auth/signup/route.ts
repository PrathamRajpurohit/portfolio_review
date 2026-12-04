import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureDatabaseSchema, getDatabaseUrl, prisma } from "@/lib/prisma";
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
} from "@/lib/portfolio-schema";
import { sanitizeText } from "@/lib/sanitize";

const SignupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Admin name must be at least 2 characters")
    .max(100),
  email: z.string().trim().email("Please enter a valid email address").max(200),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

async function countUsersSafe(): Promise<number> {
  try {
    return await prisma.user.count();
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "P2021") {
      await ensureDatabaseSchema();
      return await prisma.user.count();
    }
    throw err;
  }
}

export async function GET() {
  try {
    const userCount = await countUsersSafe();
    return NextResponse.json({ hasAdmin: userCount > 0 });
  } catch (err) {
    console.error("Signup status check error:", err);
    return NextResponse.json({ hasAdmin: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!getDatabaseUrl()) {
      return NextResponse.json(
        {
          error:
            "Database is not configured. Add DATABASE_URL (or attach Vercel Postgres) in Vercel Project Settings.",
        },
        { status: 503 }
      );
    }

    if (
      process.env.NODE_ENV === "production" &&
      !process.env.AUTH_SECRET &&
      !process.env.NEXTAUTH_SECRET
    ) {
      return NextResponse.json(
        {
          error:
            "AUTH_SECRET is missing. Add AUTH_SECRET in Vercel Project Settings → Environment Variables and redeploy.",
        },
        { status: 503 }
      );
    }

    const existingCount = await countUsersSafe();
    if (existingCount > 0) {
      return NextResponse.json(
        { error: "An admin account already exists. Please sign in." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid signup details",
        },
        { status: 400 }
      );
    }

    const name = sanitizeText(parsed.data.name);
    const email = parsed.data.email.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      await tx.siteSettings.upsert({
        where: { id: "default" },
        update: {},
        create: {
          id: "default",
          theme: "system",
          accentColor: "indigo",
          sectionOrder: DEFAULT_SECTION_ORDER,
          sectionVisibility: DEFAULT_SECTION_VISIBILITY,
          socialLinks: [],
          profilePhotoUrl: null,
          projectOverrides: {},
        },
      });

      return created;
    });

    revalidateTag("portfolio", { expire: 0 });
    revalidatePath("/");

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Admin signup error:", err);
    const message =
      err instanceof Error && err.message.includes("Can't reach database")
        ? "Cannot reach PostgreSQL database. Check DATABASE_URL in Vercel Environment Variables."
        : "Failed to create admin account. Verify DATABASE_URL and AUTH_SECRET in Vercel Settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
