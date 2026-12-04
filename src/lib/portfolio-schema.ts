import { z } from "zod";

export const LinkSchema = z.object({
  label: z.string().trim().min(1),
  url: z.string().trim().min(1),
});

export const ProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  headline: z.string().trim().nullable().optional(),
  summary: z.string().trim().nullable().optional(),
  email: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  location: z.string().trim().nullable().optional(),
  showEmail: z.boolean().optional().default(false),
  showPhone: z.boolean().optional().default(false),
  links: z.array(LinkSchema).optional().default([]),
});

export const ExperienceItemSchema = z.object({
  company: z.string().trim().min(1),
  title: z.string().trim().min(1),
  location: z.string().trim().nullable().optional(),
  startDate: z.string().trim().nullable().optional(),
  endDate: z.string().trim().nullable().optional(),
  current: z.boolean().optional().default(false),
  bullets: z.array(z.string().trim().min(1)).optional().default([]),
});

export const EducationItemSchema = z.object({
  institution: z.string().trim().min(1),
  degree: z.string().trim().nullable().optional(),
  field: z.string().trim().nullable().optional(),
  startDate: z.string().trim().nullable().optional(),
  endDate: z.string().trim().nullable().optional(),
  grade: z.string().trim().nullable().optional(),
});

export const SkillItemSchema = z.object({
  name: z.string().trim().min(1),
  category: z.string().trim().nullable().optional(),
});

export const ProjectItemSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  techStack: z.array(z.string().trim().min(1)).optional().default([]),
  url: z.string().trim().nullable().optional(),
});

export const CertificationItemSchema = z.object({
  name: z.string().trim().min(1),
  issuer: z.string().trim().nullable().optional(),
  date: z.string().trim().nullable().optional(),
  url: z.string().trim().nullable().optional(),
});

export const AchievementItemSchema = z.object({
  text: z.string().trim().min(1),
});

export const PortfolioDataSchema = z.object({
  profile: ProfileSchema,
  experience: z.array(ExperienceItemSchema).optional().default([]),
  education: z.array(EducationItemSchema).optional().default([]),
  skills: z.array(SkillItemSchema).optional().default([]),
  projects: z.array(ProjectItemSchema).optional().default([]),
  certifications: z.array(CertificationItemSchema).optional().default([]),
  achievements: z.array(AchievementItemSchema).optional().default([]),
});

export type PortfolioData = z.infer<typeof PortfolioDataSchema>;
export type ProfileData = z.infer<typeof ProfileSchema>;
export type ExperienceItem = z.infer<typeof ExperienceItemSchema>;
export type EducationItem = z.infer<typeof EducationItemSchema>;
export type SkillItem = z.infer<typeof SkillItemSchema>;
export type ProjectItem = z.infer<typeof ProjectItemSchema>;
export type CertificationItem = z.infer<typeof CertificationItemSchema>;
export type AchievementItem = z.infer<typeof AchievementItemSchema>;

export const SECTION_KEYS = [
  "hero",
  "about",
  "experience",
  "projects",
  "skills",
  "education",
  "certifications",
  "contact",
] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export type SectionVisibility = Record<SectionKey, boolean>;

export interface SocialLink {
  label: string;
  url: string;
  platform?: string;
}

export interface ProjectOverride {
  liveUrl?: string;
  screenshotUrl?: string;
}

export const DEFAULT_SECTION_ORDER: SectionKey[] = [...SECTION_KEYS];

export const DEFAULT_SECTION_VISIBILITY: SectionVisibility = {
  hero: true,
  about: true,
  experience: true,
  projects: true,
  skills: true,
  education: true,
  certifications: true,
  contact: true,
};

export const ACCENT_COLORS: Record<string, { hex: string; label: string }> = {
  indigo: { hex: "#4f46e5", label: "Indigo" },
  emerald: { hex: "#059669", label: "Emerald" },
  amber: { hex: "#d97706", label: "Amber" },
  rose: { hex: "#e11d48", label: "Rose" },
  sky: { hex: "#0284c7", label: "Sky" },
  violet: { hex: "#7c3aed", label: "Violet" },
};
