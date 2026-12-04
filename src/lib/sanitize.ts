import type { PortfolioData } from "./portfolio-schema";

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_RE = /<[^>]*>?/g;

/**
 * Strips control characters, HTML tags, and normalizes whitespace.
 * Ensures no raw HTML or script payloads can be stored or rendered.
 */
export function sanitizeText(value: string): string {
  return value
    .replace(CONTROL_CHARS_RE, "")
    .replace(HTML_TAG_RE, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeNullableText(
  value: string | null | undefined
): string | null {
  if (value == null) return null;
  const cleaned = sanitizeText(value);
  return cleaned.length > 0 ? cleaned : null;
}

/**
 * Validates and sanitizes a URL so only safe http(s) or mailto links are kept.
 */
export function sanitizeUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = sanitizeText(value);
  if (!cleaned) return null;
  if (/^(https?:\/\/|mailto:|\/)/i.test(cleaned)) {
    return cleaned;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(cleaned)) {
    return `https://${cleaned}`;
  }
  return null;
}

/**
 * Normalizes a date string toward YYYY-MM or "present".
 */
export function normalizeDateString(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  const cleaned = sanitizeText(value);
  if (!cleaned) return null;
  if (/^(present|current|now)$/i.test(cleaned)) return "present";
  if (/^\d{4}-\d{2}$/.test(cleaned)) return cleaned;
  if (/^\d{4}$/.test(cleaned)) return cleaned;

  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }
  return cleaned;
}

/**
 * Sanitizes and normalizes an entire PortfolioData object.
 */
export function sanitizePortfolioData(data: PortfolioData): PortfolioData {
  const seenSkills = new Set<string>();
  const dedupedSkills = (data.skills ?? [])
    .map((s) => ({
      name: sanitizeText(s.name),
      category: sanitizeNullableText(s.category),
    }))
    .filter((s) => {
      if (!s.name) return false;
      const key = s.name.toLowerCase();
      if (seenSkills.has(key)) return false;
      seenSkills.add(key);
      return true;
    });

  return {
    profile: {
      name: sanitizeText(data.profile.name) || "Portfolio Owner",
      headline: sanitizeNullableText(data.profile.headline),
      summary: sanitizeNullableText(data.profile.summary),
      email: sanitizeNullableText(data.profile.email),
      phone: sanitizeNullableText(data.profile.phone),
      location: sanitizeNullableText(data.profile.location),
      showEmail: Boolean(data.profile.showEmail),
      showPhone: Boolean(data.profile.showPhone),
      links: (data.profile.links ?? [])
        .map((l) => ({
          label: sanitizeText(l.label),
          url: sanitizeUrl(l.url) ?? "",
        }))
        .filter((l) => l.label && l.url),
    },
    experience: (data.experience ?? [])
      .map((exp) => ({
        company: sanitizeText(exp.company),
        title: sanitizeText(exp.title),
        location: sanitizeNullableText(exp.location),
        startDate: normalizeDateString(exp.startDate),
        endDate: exp.current ? "present" : normalizeDateString(exp.endDate),
        current: Boolean(exp.current),
        bullets: (exp.bullets ?? [])
          .map((b) => sanitizeText(b))
          .filter(Boolean),
      }))
      .filter((exp) => exp.company && exp.title),
    education: (data.education ?? [])
      .map((edu) => ({
        institution: sanitizeText(edu.institution),
        degree: sanitizeNullableText(edu.degree),
        field: sanitizeNullableText(edu.field),
        startDate: normalizeDateString(edu.startDate),
        endDate: normalizeDateString(edu.endDate),
        grade: sanitizeNullableText(edu.grade),
      }))
      .filter((edu) => edu.institution),
    skills: dedupedSkills,
    projects: (data.projects ?? [])
      .map((proj) => ({
        name: sanitizeText(proj.name),
        description: sanitizeNullableText(proj.description),
        techStack: (proj.techStack ?? [])
          .map((t) => sanitizeText(t))
          .filter(Boolean),
        url: sanitizeUrl(proj.url),
      }))
      .filter((proj) => proj.name),
    certifications: (data.certifications ?? [])
      .map((cert) => ({
        name: sanitizeText(cert.name),
        issuer: sanitizeNullableText(cert.issuer),
        date: normalizeDateString(cert.date),
        url: sanitizeUrl(cert.url),
      }))
      .filter((cert) => cert.name),
    achievements: (data.achievements ?? [])
      .map((a) => ({ text: sanitizeText(a.text) }))
      .filter((a) => a.text),
  };
}
