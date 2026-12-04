import { cacheLife, cacheTag } from "next/cache";
import { ensureDatabaseSchema, prisma } from "./prisma";
import {
  DEFAULT_SECTION_ORDER,
  DEFAULT_SECTION_VISIBILITY,
  PortfolioDataSchema,
  type PortfolioData,
  type ProjectOverride,
  type SectionKey,
  type SectionVisibility,
  type SocialLink,
} from "./portfolio-schema";

export interface PublicPortfolioPayload {
  hasAdmin: boolean;
  adminName: string | null;
  versionId: string | null;
  versionNumber: number | null;
  publishedAt: string | null;
  hasResumeFile: boolean;
  resumeFileName: string | null;
  data: PortfolioData;
  settings: {
    theme: string;
    accentColor: string;
    sectionOrder: SectionKey[];
    sectionVisibility: SectionVisibility;
    socialLinks: SocialLink[];
    profilePhotoUrl: string | null;
    projectOverrides: Record<string, ProjectOverride>;
  };
}

const EMPTY_PORTFOLIO: PortfolioData = {
  profile: {
    name: "Portfolio",
    headline: null,
    summary: null,
    email: null,
    phone: null,
    location: null,
    showEmail: false,
    showPhone: false,
    links: [],
  },
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
};

function buildFallbackPayload(): PublicPortfolioPayload {
  return {
    hasAdmin: false,
    adminName: null,
    versionId: null,
    versionNumber: null,
    publishedAt: null,
    hasResumeFile: false,
    resumeFileName: null,
    data: EMPTY_PORTFOLIO,
    settings: {
      theme: "system",
      accentColor: "indigo",
      sectionOrder: DEFAULT_SECTION_ORDER,
      sectionVisibility: DEFAULT_SECTION_VISIBILITY,
      socialLinks: [],
      profilePhotoUrl: null,
      projectOverrides: {},
    },
  };
}

export async function getPublicPortfolio(): Promise<PublicPortfolioPayload> {
  "use cache";
  cacheTag("portfolio");
  cacheLife("minutes");

  try {
    const queryPortfolio = () =>
      Promise.all([
        prisma.siteSettings.findUnique({
          where: { id: "default" },
          include: {
            activePublishedVersion: {
              include: {
                resumeFile: {
                  select: {
                    id: true,
                    originalName: true,
                  },
                },
              },
            },
          },
        }),
        prisma.user.findFirst({
          orderBy: { createdAt: "asc" },
          select: { name: true },
        }),
      ]);

    let settings;
    let adminUser;
    try {
      [settings, adminUser] = await queryPortfolio();
    } catch (innerErr) {
      if ((innerErr as { code?: string })?.code === "P2021") {
        await ensureDatabaseSchema();
        [settings, adminUser] = await queryPortfolio();
      } else {
        throw innerErr;
      }
    }

    const activeVersion = settings?.activePublishedVersion ?? null;
    const parsedData = activeVersion
      ? PortfolioDataSchema.safeParse(activeVersion.data)
      : null;

    const data: PortfolioData =
      parsedData && parsedData.success ? parsedData.data : EMPTY_PORTFOLIO;

    const sectionOrder = Array.isArray(settings?.sectionOrder)
      ? (settings.sectionOrder as SectionKey[])
      : DEFAULT_SECTION_ORDER;

    const sectionVisibility: SectionVisibility =
      settings?.sectionVisibility &&
      typeof settings.sectionVisibility === "object" &&
      !Array.isArray(settings.sectionVisibility)
        ? {
            ...DEFAULT_SECTION_VISIBILITY,
            ...(settings.sectionVisibility as Partial<SectionVisibility>),
          }
        : DEFAULT_SECTION_VISIBILITY;

    const socialLinks: SocialLink[] = Array.isArray(settings?.socialLinks)
      ? (settings.socialLinks as unknown as SocialLink[])
      : [];

    const projectOverrides: Record<string, ProjectOverride> =
      settings?.projectOverrides &&
      typeof settings.projectOverrides === "object" &&
      !Array.isArray(settings.projectOverrides)
        ? (settings.projectOverrides as unknown as Record<
            string,
            ProjectOverride
          >)
        : {};

    return {
      hasAdmin: Boolean(adminUser),
      adminName: adminUser?.name ?? null,
      versionId: activeVersion?.id ?? null,
      versionNumber: activeVersion?.versionNumber ?? null,
      publishedAt: activeVersion?.publishedAt
        ? activeVersion.publishedAt.toISOString()
        : null,
      hasResumeFile: Boolean(activeVersion?.resumeFile),
      resumeFileName: activeVersion?.resumeFile?.originalName ?? null,
      data,
      settings: {
        theme: settings?.theme ?? "system",
        accentColor: settings?.accentColor ?? "indigo",
        sectionOrder,
        sectionVisibility,
        socialLinks,
        profilePhotoUrl: settings?.profilePhotoUrl ?? null,
        projectOverrides,
      },
    };
  } catch (err) {
    // Allow static prerender/build to succeed even if DATABASE_URL is not yet reachable
    console.warn("getPublicPortfolio fallback (DB unavailable):", err);
    return buildFallbackPayload();
  }
}
