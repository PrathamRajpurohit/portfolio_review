import { PortfolioDataSchema, type PortfolioData } from "@/lib/portfolio-schema";
import { sanitizePortfolioData } from "@/lib/sanitize";

const SECTION_HEADINGS: Record<string, RegExp> = {
  summary:
    /^(summary|profile|about|about me|objective|career objective|professional summary)$/i,
  experience:
    /^(experience|work experience|employment|career history|professional experience|internships)$/i,
  education: /^(education|academic background|academics)$/i,
  skills: /^(skills|technical skills|core competencies|technologies|tech stack)$/i,
  projects: /^(projects|selected projects|key projects|personal projects|academic projects)$/i,
  certifications: /^(certifications|certificates|licenses & certifications)$/i,
  achievements:
    /^(achievements|awards|honors|publications|additional information|extracurriculars)$/i,
};

function detectSection(line: string): { key: string; inlineContent: string | null } | null {
  const colonIdx = line.indexOf(":");
  if (colonIdx > 0 && colonIdx < 32) {
    const maybeHeading = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 1).trim();
    for (const [key, regex] of Object.entries(SECTION_HEADINGS)) {
      if (regex.test(maybeHeading)) {
        return { key, inlineContent: rest || null };
      }
    }
  }
  const cleaned = line.replace(/[:\-_]+$/, "").trim();
  if (cleaned.length > 40) return null;
  for (const [key, regex] of Object.entries(SECTION_HEADINGS)) {
    if (regex.test(cleaned)) return { key, inlineContent: null };
  }
  return null;
}

/**
 * Deterministic structured parser used when LLM_API_KEY is not configured.
 * Parses common resume headings, contact lines, bullets, skills, and dates.
 */
export function parseResumeTextFallback(rawText: string): PortfolioData {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = rawText.match(/(\+?\d[\d\s\-().]{7,}\d)/);
  const urlMatches = rawText.match(/https?:\/\/[^\s,)]+/g) ?? [];

  const links = Array.from(new Set(urlMatches)).map((url) => {
    let label = "Website";
    if (url.includes("github.com")) label = "GitHub";
    else if (url.includes("linkedin.com")) label = "LinkedIn";
    else if (url.includes("x.com") || url.includes("twitter.com")) label = "Twitter";
    return { label, url };
  });

  // Top header lines before the first section heading
  const headerLines: string[] = [];
  const sections: Record<string, string[]> = {};
  let currentSection: string | null = null;

  for (const line of lines) {
    const detected = detectSection(line);
    if (detected) {
      currentSection = detected.key;
      if (!sections[currentSection]) sections[currentSection] = [];
      if (detected.inlineContent) {
        sections[currentSection].push(detected.inlineContent);
      }
      continue;
    }
    if (!currentSection) {
      headerLines.push(line);
    } else {
      sections[currentSection].push(line);
    }
  }

  const name =
    headerLines.find(
      (l) =>
        !l.includes("@") &&
        !l.startsWith("http") &&
        !/\d{4}/.test(l) &&
        l.length <= 60
    ) || "Portfolio Owner";

  const headline =
    headerLines.find(
      (l) =>
        l !== name &&
        !l.includes("@") &&
        !l.startsWith("http") &&
        l.length <= 120
    ) ?? null;

  const summary = sections.summary?.join(" ") || null;

  // Parse skills (split by commas, pipes, bullets, or middots)
  const skills: Array<{ name: string; category: string | null }> = [];
  for (const line of sections.skills ?? []) {
    const colonIdx = line.indexOf(":");
    let category: string | null = "General";
    let rest = line;
    if (colonIdx > 0 && colonIdx < 28) {
      category = line.slice(0, colonIdx).trim();
      rest = line.slice(colonIdx + 1);
    }
    const items = rest
      .split(/[,|•·]+/)
      .map((s) => s.replace(/^[-*]\s*/, "").trim())
      .filter((s) => s.length > 0 && s.length <= 40);
    for (const item of items) {
      skills.push({ name: item, category });
    }
  }

  // Parse experience
  const experience: PortfolioData["experience"] = [];
  let currentExp: PortfolioData["experience"][number] | null = null;

  for (const line of sections.experience ?? []) {
    const isBullet = /^[-•*▪◦]/.test(line);
    if (isBullet && currentExp) {
      currentExp.bullets.push(line.replace(/^[-•*▪◦]\s*/, "").trim());
      continue;
    }

    const dateMatch = line.match(
      /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4}-\d{2}|\d{4})\s*[-–—to]+\s*(Present|Current|Now|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}|\d{4}-\d{2}|\d{4})/i
    );

    if (dateMatch || line.includes("|") || line.includes(" - ")) {
      if (currentExp) experience.push(currentExp);
      const cleanLine = dateMatch
        ? line.replace(dateMatch[0], "").replace(/[()|]+/g, " ").trim()
        : line;
      const parts = cleanLine
        .split(/\s*[|@–—-]\s*/)
        .map((p) => p.trim())
        .filter(Boolean);

      const isCurrent = dateMatch
        ? /^(present|current|now)$/i.test(dateMatch[2])
        : false;

      currentExp = {
        title: parts[0] || "Role",
        company: parts[1] || parts[0] || "Company",
        location: parts[2] || null,
        startDate: dateMatch?.[1] ?? null,
        endDate: isCurrent ? "present" : dateMatch?.[2] ?? null,
        current: isCurrent,
        bullets: [],
      };
    } else if (!currentExp) {
      currentExp = {
        title: line,
        company: "Organization",
        location: null,
        startDate: null,
        endDate: null,
        current: false,
        bullets: [],
      };
    } else {
      currentExp.bullets.push(line);
    }
  }
  if (currentExp) experience.push(currentExp);

  // Parse education (merge CGPA/GPA lines and university lines intelligently)
  const education: PortfolioData["education"] = [];
  for (const rawLine of sections.education ?? []) {
    const line = rawLine.replace(/^[-•*▪◦]\s*/, "").trim();
    if (!line) continue;

    if (/^(cgpa|gpa|grade|percentage)\s*[:\-]/i.test(line) && education.length > 0) {
      education[education.length - 1].grade = line.replace(/^(cgpa|gpa|grade|percentage)\s*[:\-]\s*/i, "").trim();
      continue;
    }

    const rangeMatch = line.match(/(\d{4})\s*[-–—]\s*(\d{4}|Present)/i);
    const singleYearMatch = !rangeMatch ? line.match(/\b(19\d{2}|20\d{2})\b/) : null;
    const withoutDates = line
      .replace(rangeMatch?.[0] ?? "", "")
      .replace(singleYearMatch?.[0] ?? "", "")
      .trim();

    if (
      education.length > 0 &&
      !education[education.length - 1].degree &&
      /(university|institute|college|school|academy)/i.test(withoutDates)
    ) {
      // Previous line was degree/field, current line is institution
      education[education.length - 1].degree = education[education.length - 1].institution;
      education[education.length - 1].institution = withoutDates || line;
      if (rangeMatch) {
        education[education.length - 1].startDate = rangeMatch[1];
        education[education.length - 1].endDate = rangeMatch[2];
      } else if (singleYearMatch) {
        education[education.length - 1].endDate = singleYearMatch[1];
      }
      continue;
    }

    const parts = withoutDates.split(/\s*[|–—-]\s*/).filter(Boolean);
    education.push({
      institution: parts[0] || line,
      degree: parts[1] || null,
      field: parts[2] || null,
      startDate: rangeMatch?.[1] ?? null,
      endDate: rangeMatch?.[2] ?? singleYearMatch?.[1] ?? null,
      grade: null,
    });
  }

  // Parse projects (group bullet lines under the preceding project heading)
  const projects: PortfolioData["projects"] = [];
  let currentProject: PortfolioData["projects"][number] | null = null;
  for (const line of sections.projects ?? []) {
    const isBullet = /^[-•*▪◦]/.test(line);
    if (isBullet) {
      const cleanBullet = line.replace(/^[-•*▪◦]\s*/, "").trim();
      if (currentProject) {
        currentProject.description = currentProject.description
          ? `${currentProject.description} ${cleanBullet}`
          : cleanBullet;
      }
      continue;
    }

    const looksLikeContinuation =
      currentProject &&
      (/^[a-z]/.test(line) || line.endsWith(".") || line.length > 90);
    if (looksLikeContinuation && currentProject) {
      currentProject.description = currentProject.description
        ? `${currentProject.description} ${line}`
        : line;
      continue;
    }

    if (currentProject) projects.push(currentProject);
    const cleaned = line.replace(/^[-•*▪◦]\s*/, "").trim();
    const parts = cleaned.split(/\s*[|:]\s*/);
    const techMatch = cleaned.match(/\(([^)]+)\)$/);
    const techStack = techMatch
      ? techMatch[1]
          .split(/[,/]/)
          .map((t) => t.trim())
          .filter((t) => t.length > 0 && t.length <= 30)
      : [];
    currentProject = {
      name: (parts[0] || cleaned).replace(/\s*\([^)]+\)$/, "").slice(0, 80),
      description: parts.slice(1).join(" - ") || null,
      techStack,
      url: null,
    };
  }
  if (currentProject) projects.push(currentProject);

  // Parse certifications (skip standalone "[link]" tokens)
  const certifications: PortfolioData["certifications"] = (
    sections.certifications ?? []
  )
    .map((line) => line.replace(/^[-•*▪◦]\s*/, "").replace(/\[link\]/gi, "").trim())
    .filter((line) => line.length > 2)
    .map((name) => ({
      name,
      issuer: null,
      date: null,
      url: null,
    }));

  // Parse achievements
  const achievements: PortfolioData["achievements"] = (
    sections.achievements ?? []
  ).map((line) => ({
    text: line.replace(/^[-•*]\s*/, "").trim(),
  }));

  const validated = PortfolioDataSchema.parse({
    profile: {
      name,
      headline,
      summary,
      email: emailMatch?.[0] ?? null,
      phone: phoneMatch?.[0]?.trim() ?? null,
      location: null,
      showEmail: false,
      showPhone: false,
      links,
    },
    experience,
    education,
    skills,
    projects,
    certifications,
    achievements,
  });

  return sanitizePortfolioData(validated);
}
