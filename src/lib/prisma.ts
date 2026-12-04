import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  schemaReady: Promise<void> | undefined;
};

export function getDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL ||
    undefined
  );
}

function createPrismaClient(): PrismaClient {
  const url = getDatabaseUrl();
  return new PrismaClient({
    ...(url ? { datasources: { db: { url } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

/**
 * Idempotently creates required PostgreSQL enums and tables if a fresh cloud
 * database has not had `prisma db push` run yet.
 */
export async function ensureDatabaseSchema(): Promise<void> {
  if (!globalForPrisma.schemaReady) {
    globalForPrisma.schemaReady = (async () => {
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          CREATE TYPE "ParseStatus" AS ENUM ('UPLOADED', 'PARSING', 'READY', 'FAILED');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          CREATE TYPE "VersionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "User" (
          "id" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "name" TEXT,
          "passwordHash" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "User_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "ResumeFile" (
          "id" TEXT NOT NULL,
          "storageKey" TEXT NOT NULL,
          "originalName" TEXT NOT NULL,
          "mimeType" TEXT NOT NULL,
          "sizeBytes" INTEGER NOT NULL,
          "fileData" BYTEA,
          "rawText" TEXT,
          "parseStatus" "ParseStatus" NOT NULL DEFAULT 'UPLOADED',
          "parseError" TEXT,
          "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "ResumeFile_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "ResumeFile_storageKey_key" ON "ResumeFile"("storageKey");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "PortfolioVersion" (
          "id" TEXT NOT NULL,
          "versionNumber" SERIAL NOT NULL,
          "resumeFileId" TEXT,
          "data" JSONB NOT NULL,
          "status" "VersionStatus" NOT NULL DEFAULT 'DRAFT',
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "publishedAt" TIMESTAMP(3),
          "note" TEXT,
          CONSTRAINT "PortfolioVersion_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "SiteSettings" (
          "id" TEXT NOT NULL DEFAULT 'default',
          "theme" TEXT NOT NULL DEFAULT 'system',
          "accentColor" TEXT NOT NULL DEFAULT 'indigo',
          "sectionOrder" JSONB NOT NULL,
          "sectionVisibility" JSONB NOT NULL,
          "socialLinks" JSONB NOT NULL,
          "profilePhotoUrl" TEXT,
          "projectOverrides" JSONB NOT NULL DEFAULT '{}',
          "activePublishedVersionId" TEXT,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(`
        CREATE UNIQUE INDEX IF NOT EXISTS "SiteSettings_activePublishedVersionId_key" ON "SiteSettings"("activePublishedVersionId");
      `);
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "ContactMessage" (
          "id" TEXT NOT NULL,
          "name" TEXT NOT NULL,
          "email" TEXT NOT NULL,
          "message" TEXT NOT NULL,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "read" BOOLEAN NOT NULL DEFAULT false,
          CONSTRAINT "ContactMessage_pkey" PRIMARY KEY ("id")
        );
      `);
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          ALTER TABLE "PortfolioVersion"
            ADD CONSTRAINT "PortfolioVersion_resumeFileId_fkey"
            FOREIGN KEY ("resumeFileId") REFERENCES "ResumeFile"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
      await prisma.$executeRawUnsafe(`
        DO $$ BEGIN
          ALTER TABLE "SiteSettings"
            ADD CONSTRAINT "SiteSettings_activePublishedVersionId_fkey"
            FOREIGN KEY ("activePublishedVersionId") REFERENCES "PortfolioVersion"("id")
            ON DELETE SET NULL ON UPDATE CASCADE;
        EXCEPTION
          WHEN duplicate_object THEN null;
        END $$;
      `);
    })().catch((err) => {
      globalForPrisma.schemaReady = undefined;
      throw err;
    });
  }
  return globalForPrisma.schemaReady;
}
