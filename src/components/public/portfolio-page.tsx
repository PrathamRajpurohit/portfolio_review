import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  FolderGit2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { PublicPortfolioPayload } from "@/lib/public-portfolio";
import { ACCENT_COLORS, type SectionKey } from "@/lib/portfolio-schema";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { ContactForm } from "@/components/public/contact-form";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { ScrollProgress } from "@/components/public/scroll-progress";
import { SkillsShowcase } from "@/components/public/skills-showcase";

function formatDateRange(
  start?: string | null,
  end?: string | null,
  current?: boolean
): string | null {
  if (!start && !end) return null;
  const endLabel = current ? "Present" : end || "";
  if (start && endLabel) return `${start} — ${endLabel}`;
  return start || endLabel || null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SECTION_LABELS: Record<SectionKey, string> = {
  hero: "Home",
  about: "About",
  experience: "Experience",
  projects: "Projects",
  skills: "Skills",
  education: "Education",
  certifications: "Certifications",
  contact: "Contact",
};

function SectionHeader({
  eyebrow,
  title,
  icon,
}: {
  eyebrow: string;
  title: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)]/80 px-3 py-1 text-[11px] font-mono uppercase tracking-widest text-[var(--accent)]">
        {icon}
        <span>{eyebrow}</span>
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--foreground)]">
        {title}
      </h2>
    </div>
  );
}

export function PortfolioPage({
  portfolio,
}: {
  portfolio: PublicPortfolioPayload;
}) {
  const { data, settings, hasResumeFile } = portfolio;
  const { profile } = data;
  const accentHex =
    ACCENT_COLORS[settings.accentColor]?.hex ?? ACCENT_COLORS.indigo.hex;

  const combinedLinks = [
    ...settings.socialLinks,
    ...(profile.links ?? []).filter(
      (pl) =>
        !settings.socialLinks.some(
          (sl) => sl.url.toLowerCase() === pl.url.toLowerCase()
        )
    ),
  ];

  const hasContent: Record<SectionKey, boolean> = {
    hero: Boolean(profile.name),
    about: Boolean(profile.summary) || (data.achievements?.length ?? 0) > 0,
    experience: (data.experience?.length ?? 0) > 0,
    projects: (data.projects?.length ?? 0) > 0,
    skills: (data.skills?.length ?? 0) > 0,
    education: (data.education?.length ?? 0) > 0,
    certifications: (data.certifications?.length ?? 0) > 0,
    contact: true,
  };

  const activeSections = settings.sectionOrder.filter(
    (key) => settings.sectionVisibility[key] && hasContent[key]
  );

  const skillsByCategory = data.skills.reduce<Record<string, string[]>>(
    (acc, skill) => {
      const cat = skill.category?.trim() || "General";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(skill.name);
      return acc;
    },
    {}
  );

  const initials = getInitials(profile.name);
  const stats = [
    { label: "Experience", value: data.experience.length },
    { label: "Projects", value: data.projects.length },
    { label: "Skills", value: data.skills.length },
    { label: "Certs", value: data.certifications.length },
  ].filter((s) => s.value > 0);

  const topSkills = data.skills.slice(0, 6);

  const renderSection = (key: SectionKey) => {
    switch (key) {
      case "hero":
        return (
          <section
            key="hero"
            id="hero"
            className="relative py-16 sm:py-24 border-b border-[var(--border)]/70"
          >
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)]/90 px-3.5 py-1 text-xs font-medium text-[var(--foreground)] shadow-xs">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    Open to opportunities
                  </span>
                  {profile.location && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--card)]/80 px-3 py-1 text-xs text-[var(--muted-foreground)]">
                      <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{profile.location}</span>
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl leading-[1.06] text-[var(--foreground)]">
                    {profile.name}
                  </h1>
                  {profile.headline && (
                    <p className="text-lg sm:text-2xl font-medium text-[var(--muted-foreground)] leading-relaxed max-w-2xl">
                      {profile.headline}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {hasResumeFile && (
                    <a
                      href="/api/public/resume"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-white shadow-lg shadow-[var(--accent)]/25 transition-all hover:opacity-90 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                    >
                      <Download className="h-4 w-4" />
                      Download Resume
                    </a>
                  )}
                  {settings.sectionVisibility.contact && (
                    <a
                      href="#contact"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)]/90 px-6 text-sm font-semibold text-[var(--foreground)] transition-all hover:bg-[var(--muted)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                    >
                      <Mail className="h-4 w-4 text-[var(--accent)]" />
                      Get in Touch
                    </a>
                  )}
                </div>

                {combinedLinks.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    {combinedLinks.map((link) => (
                      <a
                        key={`${link.label}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)]/70 px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--accent)]/50 transition-colors"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Right-side Bento Snapshot Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl border border-[var(--border)] bg-[var(--card)]/85 p-6 shadow-xl backdrop-blur-md">
                  <div className="flex items-center gap-4 pb-5 border-b border-[var(--border)]">
                    {settings.profilePhotoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={settings.profilePhotoUrl}
                        alt={`${profile.name} portrait`}
                        className="h-16 w-16 rounded-2xl object-cover border border-[var(--border)] shrink-0"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-white shadow-md"
                        style={{
                          background:
                            "linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 55%, #000))",
                        }}
                      >
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent)]">
                        Portfolio Snapshot
                      </p>
                      <p className="font-semibold truncate text-[var(--foreground)]">
                        {profile.name}
                      </p>
                      {data.experience[0] ? (
                        <p className="text-xs text-[var(--muted-foreground)] truncate">
                          {data.experience[0].title} @ {data.experience[0].company}
                        </p>
                      ) : data.education[0] ? (
                        <p className="text-xs text-[var(--muted-foreground)] truncate">
                          {data.education[0].institution}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {stats.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 py-5 border-b border-[var(--border)]">
                      {stats.map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-2xl border border-[var(--border)] bg-[var(--muted)]/50 px-3.5 py-2.5"
                        >
                          <p className="text-xl font-bold font-mono text-[var(--foreground)]">
                            {stat.value}
                          </p>
                          <p className="text-[11px] text-[var(--muted-foreground)]">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {topSkills.length > 0 && (
                    <div className="pt-4 space-y-2.5">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted-foreground)] flex items-center gap-1.5">
                        <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" />
                        Core Stack
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {topSkills.map((s) => (
                          <span
                            key={s.name}
                            className="rounded-md bg-[var(--accent)]/10 px-2.5 py-1 text-xs font-medium text-[var(--accent)]"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      case "about":
        return (
          <section
            key="about"
            id="about"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <SectionHeader
                    eyebrow="Overview"
                    title="About Me"
                    icon={<Sparkles className="h-3.5 w-3.5" />}
                  />
                </div>
                <div className="lg:col-span-8 space-y-6">
                  {profile.summary && (
                    <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-6 sm:p-8 shadow-xs">
                      <p className="text-base sm:text-lg leading-relaxed text-[var(--foreground)]/90">
                        {profile.summary}
                      </p>
                    </div>
                  )}
                  {data.achievements && data.achievements.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
                        Highlights &amp; Achievements
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {data.achievements.map((item, idx) => (
                          <div
                            key={idx}
                            className="portfolio-card-glow flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)]/80 p-4 text-sm text-[var(--foreground)]"
                          >
                            <span className="mt-1.5 h-2 w-2 rounded-full bg-[var(--accent)] shrink-0" />
                            <span className="leading-relaxed">{item.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </ScrollReveal>
          </section>
        );

      case "experience":
        return (
          <section
            key="experience"
            id="experience"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="space-y-10">
                <SectionHeader
                  eyebrow="Career"
                  title="Experience"
                  icon={<Briefcase className="h-3.5 w-3.5" />}
                />

                <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2 sm:before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[var(--accent)] before:via-[var(--border)] before:to-transparent">
                  {data.experience.map((exp, idx) => {
                    const range = formatDateRange(
                      exp.startDate,
                      exp.endDate,
                      exp.current
                    );
                    return (
                      <div key={idx} className="relative">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[21px] sm:-left-[27px] top-6 h-3.5 w-3.5 rounded-full border-2 border-[var(--background)] ${
                            exp.current
                              ? "bg-[var(--accent)] ring-4 ring-[var(--accent)]/20"
                              : "bg-[var(--border)]"
                          }`}
                        />
                        <div className="portfolio-card-glow rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-6">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-lg font-semibold text-[var(--foreground)]">
                                  {exp.title}
                                </h3>
                                {exp.current && (
                                  <Badge variant="success">Current</Badge>
                                )}
                              </div>
                              <p className="text-sm font-medium text-[var(--accent)] mt-1">
                                {exp.company}
                                {exp.location ? ` · ${exp.location}` : ""}
                              </p>
                            </div>
                            {range && (
                              <span className="inline-flex w-fit items-center rounded-full border border-[var(--border)] bg-[var(--muted)]/60 px-3 py-1 text-xs font-mono text-[var(--muted-foreground)] shrink-0">
                                {range}
                              </span>
                            )}
                          </div>
                          {exp.bullets && exp.bullets.length > 0 && (
                            <ul className="mt-4 space-y-2 text-sm text-[var(--muted-foreground)]">
                              {exp.bullets.map((bullet, bIdx) => (
                                <li
                                  key={bIdx}
                                  className="flex items-start gap-2.5 leading-relaxed"
                                >
                                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]/60 shrink-0" />
                                  <span>{bullet}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </section>
        );

      case "projects":
        return (
          <section
            key="projects"
            id="projects"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="space-y-10">
                <SectionHeader
                  eyebrow="Selected Work"
                  title="Projects"
                  icon={<FolderGit2 className="h-3.5 w-3.5" />}
                />
                <div className="grid gap-6 sm:grid-cols-2">
                  {data.projects.map((project, idx) => {
                    const override = settings.projectOverrides[project.name];
                    const liveUrl = override?.liveUrl || project.url;
                    const screenshotUrl = override?.screenshotUrl;
                    const num = String(idx + 1).padStart(2, "0");

                    return (
                      <article
                        key={idx}
                        className="portfolio-card-glow group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]/90"
                      >
                        <div>
                          {screenshotUrl ? (
                            <div className="aspect-video w-full overflow-hidden border-b border-[var(--border)] bg-[var(--muted)]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={screenshotUrl}
                                alt={`${project.name} preview`}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:group-hover:scale-100"
                              />
                            </div>
                          ) : (
                            <div
                              aria-hidden="true"
                              className="h-1.5 w-full"
                              style={{
                                background:
                                  "linear-gradient(90deg, var(--accent), transparent)",
                              }}
                            />
                          )}
                          <div className="p-6 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1">
                                <span className="text-[11px] font-mono text-[var(--accent)]">
                                  PROJECT {num}
                                </span>
                                <h3 className="text-lg font-semibold text-[var(--foreground)] group-hover:text-[var(--accent)] transition-colors">
                                  {project.name}
                                </h3>
                              </div>
                              {liveUrl && (
                                <a
                                  href={liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`View ${project.name}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--muted)]/60 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:border-[var(--accent)] transition-colors shrink-0"
                                >
                                  <ArrowUpRight className="h-4 w-4" />
                                </a>
                              )}
                            </div>

                            {project.description && (
                              <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                                {project.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {project.techStack && project.techStack.length > 0 && (
                          <div className="px-6 pb-6 pt-1 flex flex-wrap gap-1.5">
                            {project.techStack.map((tech) => (
                              <Badge key={tech} variant="secondary">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </section>
        );

      case "skills":
        return (
          <section
            key="skills"
            id="skills"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="space-y-8">
                <SectionHeader
                  eyebrow="Capabilities"
                  title="Skills &amp; Technologies"
                  icon={<Code2 className="h-3.5 w-3.5" />}
                />
                <SkillsShowcase skillsByCategory={skillsByCategory} />
              </div>
            </ScrollReveal>
          </section>
        );

      case "education":
        return (
          <section
            key="education"
            id="education"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="space-y-10">
                <SectionHeader
                  eyebrow="Academics"
                  title="Education"
                  icon={<GraduationCap className="h-3.5 w-3.5" />}
                />
                <div className="grid gap-5 sm:grid-cols-2">
                  {data.education.map((edu, idx) => {
                    const range = formatDateRange(edu.startDate, edu.endDate);
                    const degreeLine = [edu.degree, edu.field]
                      .filter(Boolean)
                      .join(" in ");
                    return (
                      <div
                        key={idx}
                        className="portfolio-card-glow rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-6 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                            {edu.institution}
                          </h3>
                          {range && (
                            <span className="rounded-full border border-[var(--border)] bg-[var(--muted)]/60 px-2.5 py-0.5 text-[11px] font-mono text-[var(--muted-foreground)] shrink-0">
                              {range}
                            </span>
                          )}
                        </div>
                        {degreeLine && (
                          <p className="text-sm text-[var(--muted-foreground)]">
                            {degreeLine}
                          </p>
                        )}
                        {edu.grade && (
                          <div>
                            <Badge variant="default">{edu.grade}</Badge>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </section>
        );

      case "certifications":
        return (
          <section
            key="certifications"
            id="certifications"
            className="py-16 sm:py-20 border-b border-[var(--border)]/70"
          >
            <ScrollReveal>
              <div className="space-y-10">
                <SectionHeader
                  eyebrow="Credentials"
                  title="Certifications"
                  icon={<Award className="h-3.5 w-3.5" />}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  {data.certifications.map((cert, idx) => (
                    <div
                      key={idx}
                      className="portfolio-card-glow flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)]/90 p-5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/12 text-[var(--accent)]">
                          <Award className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-semibold text-[var(--foreground)]">
                            {cert.name}
                          </h3>
                          {(cert.issuer || cert.date) && (
                            <p className="text-xs text-[var(--muted-foreground)] mt-1">
                              {[cert.issuer, cert.date]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      {cert.url && (
                        <a
                          href={cert.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Verify ${cert.name}`}
                          className="text-[var(--muted-foreground)] hover:text-[var(--accent)] transition-colors shrink-0"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </section>
        );

      case "contact":
        return (
          <section key="contact" id="contact" className="py-16 sm:py-20">
            <ScrollReveal>
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-5">
                  <SectionHeader
                    eyebrow="Connect"
                    title="Let's Work Together"
                    icon={<Mail className="h-3.5 w-3.5" />}
                  />
                  <p className="text-sm sm:text-base text-[var(--muted-foreground)] leading-relaxed">
                    Have a project in mind, a role to discuss, or just want to
                    say hello? Drop a message and I&apos;ll get back to you.
                  </p>

                  <div className="space-y-3 pt-1">
                    {profile.showEmail && profile.email && (
                      <a
                        href={`mailto:${profile.email}`}
                        className="portfolio-card-glow flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)]/90 p-3.5 text-sm"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-[var(--accent)]">
                          <Mail className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono uppercase text-[var(--muted-foreground)]">
                            Email
                          </p>
                          <p className="font-medium truncate">{profile.email}</p>
                        </div>
                      </a>
                    )}
                    {profile.showPhone && profile.phone && (
                      <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)]/90 p-3.5 text-sm">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-[var(--accent)]">
                          <Phone className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[11px] font-mono uppercase text-[var(--muted-foreground)]">
                            Phone
                          </p>
                          <p className="font-medium">{profile.phone}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="rounded-3xl border border-[var(--border)] bg-[var(--card)]/90 p-6 sm:p-8 shadow-sm">
                    <ContactForm />
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </section>
        );
    }
  };

  return (
    <div
      style={{ "--accent": accentHex } as React.CSSProperties}
      className="relative min-h-screen flex flex-col bg-[var(--background)] text-[var(--foreground)] overflow-x-hidden"
    >
      <ScrollProgress />

      {/* Atmospheric spotlight + subtle dot grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] portfolio-spotlight"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] portfolio-dot-grid opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[var(--accent)] focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--border)]/80 bg-[var(--background)]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="#hero"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-sm sm:text-base truncate"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {initials}
            </span>
            <span className="truncate">{profile.name}</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--card)]/70 px-2 py-1 text-xs font-medium text-[var(--muted-foreground)]"
          >
            {activeSections
              .filter((k) => k !== "hero")
              .map((key) => (
                <a
                  key={key}
                  href={`#${key}`}
                  className="rounded-full px-3 py-1 hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
                >
                  {SECTION_LABELS[key]}
                </a>
              ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {hasResumeFile && (
              <a
                href="/api/public/resume"
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium hover:border-[var(--accent)]/60 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                Resume
              </a>
            )}
            <ThemeToggle />
            <Link
              href="/admin"
              className="inline-flex h-9 items-center rounded-lg px-2.5 text-xs font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        {activeSections.map((key) => renderSection(key))}
      </main>

      <footer className="relative z-10 border-t border-[var(--border)]/80 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[var(--muted-foreground)] sm:flex-row sm:px-6">
          <p>
            ©{" "}
            {portfolio.publishedAt
              ? portfolio.publishedAt.slice(0, 4)
              : "2026"}{" "}
            {profile.name}. Crafted from structured resume data.
          </p>
          {portfolio.versionNumber && (
            <p className="font-mono rounded-full border border-[var(--border)] px-2.5 py-0.5">
              Live Snapshot v{portfolio.versionNumber}
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
