import { describe, it, expect, vi } from "vitest";
import { validateResumeBuffer, MAX_RESUME_BYTES } from "../validate-file";
import { extractResumeText, ScannedPdfError } from "../extract-text";
import { extractStructuredPortfolio } from "../llm-extract";
import { parseResumeTextFallback } from "../fallback-extract";
import { sanitizePortfolioData } from "@/lib/sanitize";

vi.mock("pdf-parse", () => ({
  PDFParse: class {
    async getText() {
      return { text: "Short scanned text" };
    }
    async destroy() {}
  },
}));

const SAMPLE_SINGLE_COLUMN_RESUME = `
Elena Vance
Staff Backend Engineer | Seattle, WA | elena@example.com
Summary: Distributed systems engineer specializing in Go, Kafka, and PostgreSQL.
Experience:
Stripe - Staff Software Engineer (2022-01 - Present)
- Scaled ledger settlement pipelines to 50k TPS.
- Mentored 8 engineers across payments infrastructure.
Education:
University of Washington - B.S. Computer Science (2013 - 2017)
Skills: Go, PostgreSQL, Kafka, Kubernetes
`;

const SAMPLE_TWO_COLUMN_RESUME = `
MARCUS CHEN                          SKILLS
Product Engineer                     TypeScript, React, Next.js
marcus.chen@example.com              Tailwind CSS, GraphQL, Node.js
San Francisco, CA

EXPERIENCE                           EDUCATION
Linear | Senior Frontend Engineer    UC Berkeley
2021-04 - Present                    B.A. Cognitive Science, 2019
- Built keyboard-first command menu
- Improved editor frame times by 45%
`;

const SAMPLE_DOCX_RESUME = `
Priya Nair
Data Platform Architect | Austin, TX | priya@example.com
Experience:
Snowflake - Senior Data Engineer (2020-02 - 2024-10)
- Designed multi-cloud ingestion connectors in Python and Spark.
Projects:
Lakehouse Sync - Open-source CDC tool for Apache Iceberg.
Certifications:
Google Cloud Professional Data Engineer (2023-06)
`;

describe("validateResumeBuffer", () => {
  it("accepts valid PDF magic bytes under 5 MB", () => {
    const buf = Buffer.from("%PDF-1.4 sample content");
    const res = validateResumeBuffer(buf, "resume.pdf", "application/pdf");
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.kind).toBe("pdf");
  });

  it("accepts valid DOCX ZIP magic bytes under 5 MB", () => {
    const buf = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const res = validateResumeBuffer(
      buf,
      "resume.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.kind).toBe("docx");
  });

  it("rejects files larger than 5 MB", () => {
    const buf = Buffer.alloc(MAX_RESUME_BYTES + 1, 0x25);
    buf.write("%PDF-", 0, "ascii");
    const res = validateResumeBuffer(buf, "huge.pdf", "application/pdf");
    expect(res.ok).toBe(false);
  });

  it("rejects spoofed extension with invalid magic bytes", () => {
    const buf = Buffer.from("not actually a pdf");
    const res = validateResumeBuffer(buf, "fake.pdf", "application/pdf");
    expect(res.ok).toBe(false);
  });
});

describe("extractResumeText", () => {
  it("throws ScannedPdfError when extracted PDF text is under 200 chars", async () => {
    const buf = Buffer.from("%PDF-1.4");
    await expect(extractResumeText(buf, "pdf")).rejects.toThrow(
      ScannedPdfError
    );
  });
});

describe("extractStructuredPortfolio", () => {
  it("extracts valid JSON for single-column, two-column, and DOCX resumes", async () => {
    for (const [label, sampleText] of [
      ["single-column", SAMPLE_SINGLE_COLUMN_RESUME],
      ["two-column", SAMPLE_TWO_COLUMN_RESUME],
      ["docx", SAMPLE_DOCX_RESUME],
    ] as const) {
      const mockCompleter = vi.fn(async () =>
        JSON.stringify({
          profile: {
            name: `Candidate (${label})`,
            headline: "Engineer",
            summary: "Experienced builder",
            email: "test@example.com",
            phone: null,
            location: "Remote",
            showEmail: false,
            showPhone: false,
            links: [],
          },
          experience: [
            {
              company: "Acme Corp",
              title: "Senior Engineer",
              location: null,
              startDate: "2022-01",
              endDate: "present",
              current: true,
              bullets: ["Shipped core platform"],
            },
          ],
          education: [],
          skills: [
            { name: "TypeScript", category: "Languages" },
            { name: "typescript", category: "Languages" },
          ],
          projects: [],
          certifications: [],
          achievements: [],
        })
      );

      const parsed = await extractStructuredPortfolio(sampleText, mockCompleter);
      expect(parsed.profile.name).toBe(`Candidate (${label})`);
      expect(parsed.skills).toHaveLength(1); // deduped
      expect(mockCompleter).toHaveBeenCalledTimes(1);
    }
  });

  it("retries once when first LLM output is invalid JSON or fails Zod, then succeeds", async () => {
    const mockCompleter = vi
      .fn()
      .mockResolvedValueOnce("{ invalid json")
      .mockResolvedValueOnce(
        JSON.stringify({
          profile: { name: "Recovered User" },
        })
      );

    const parsed = await extractStructuredPortfolio(
      SAMPLE_SINGLE_COLUMN_RESUME,
      mockCompleter
    );
    expect(parsed.profile.name).toBe("Recovered User");
    expect(mockCompleter).toHaveBeenCalledTimes(2);
    expect(mockCompleter.mock.calls[1][1]).toContain("previous output was invalid");
  });

  it("throws after retry if second LLM output is also invalid", async () => {
    const mockCompleter = vi
      .fn()
      .mockResolvedValueOnce(JSON.stringify({ profile: { name: "" } }))
      .mockResolvedValueOnce(JSON.stringify({ profile: { name: "" } }));

    await expect(
      extractStructuredPortfolio(SAMPLE_SINGLE_COLUMN_RESUME, mockCompleter)
    ).rejects.toThrow("LLM extraction failed after retry");
    expect(mockCompleter).toHaveBeenCalledTimes(2);
  });
});

describe("sanitizePortfolioData", () => {
  it("strips HTML tags and normalizes dates", () => {
    const sanitized = sanitizePortfolioData({
      profile: {
        name: "<b>Jane</b> Doe",
        headline: "<script>alert(1)</script>Architect",
        summary: null,
        email: null,
        phone: null,
        location: null,
        showEmail: false,
        showPhone: false,
        links: [{ label: "Site", url: "javascript:alert(1)" }],
      },
      experience: [
        {
          company: "TestCo",
          title: "Lead",
          location: null,
          startDate: "Jan 2021",
          endDate: "Current",
          current: true,
          bullets: ["<i>Built</i> API"],
        },
      ],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      achievements: [],
    });

    expect(sanitized.profile.name).toBe("Jane Doe");
    expect(sanitized.profile.headline).toBe("alert(1)Architect");
    expect(sanitized.profile.links).toHaveLength(0); // javascript: URL rejected
    expect(sanitized.experience[0].startDate).toBe("2021-01");
    expect(sanitized.experience[0].endDate).toBe("present");
    expect(sanitized.experience[0].bullets[0]).toBe("Built API");
  });
});

describe("parseResumeTextFallback", () => {
  it("parses name, experience, skills, and education when LLM_API_KEY is unset", () => {
    const parsed = parseResumeTextFallback(SAMPLE_SINGLE_COLUMN_RESUME);
    expect(parsed.profile.name).toBe("Elena Vance");
    expect(parsed.profile.email).toBe("elena@example.com");
    expect(parsed.experience.length).toBeGreaterThanOrEqual(1);
    expect(parsed.skills.map((s) => s.name)).toContain("Go");
    expect(parsed.education.length).toBeGreaterThanOrEqual(1);
  });
});
