import { PortfolioDataSchema, type PortfolioData } from "@/lib/portfolio-schema";
import { sanitizePortfolioData } from "@/lib/sanitize";
import { parseResumeTextFallback } from "./fallback-extract";

export interface LlmConfig {
  provider: "gemini" | "openai" | "anthropic";
  apiKey: string;
  model: string;
}

export type LlmCompleter = (
  systemPrompt: string,
  userPrompt: string
) => Promise<string>;

const SYSTEM_PROMPT = `You are a precise resume-to-JSON extraction engine.
Extract structured portfolio data from the provided resume text.
Rules:
1. Return ONLY valid JSON matching the exact schema below. Do not include markdown fences or commentary.
2. Never invent, guess, or hallucinate information not present in the resume text.
3. Use null for missing scalar fields and [] for missing arrays.
4. Normalize dates to "YYYY-MM" (or "YYYY" if month is unavailable) and use "present" for current roles' endDate.
5. Preserve the original bullet order for experience items.

Required JSON schema:
{
  "profile": {
    "name": "string (required)",
    "headline": "string | null",
    "summary": "string | null",
    "email": "string | null",
    "phone": "string | null",
    "location": "string | null",
    "showEmail": false,
    "showPhone": false,
    "links": [{ "label": "string", "url": "string" }]
  },
  "experience": [
    {
      "company": "string",
      "title": "string",
      "location": "string | null",
      "startDate": "string | null",
      "endDate": "string | null",
      "current": false,
      "bullets": ["string"]
    }
  ],
  "education": [
    {
      "institution": "string",
      "degree": "string | null",
      "field": "string | null",
      "startDate": "string | null",
      "endDate": "string | null",
      "grade": "string | null"
    }
  ],
  "skills": [
    { "name": "string", "category": "string | null" }
  ],
  "projects": [
    {
      "name": "string",
      "description": "string | null",
      "techStack": ["string"],
      "url": "string | null"
    }
  ],
  "certifications": [
    {
      "name": "string",
      "issuer": "string | null",
      "date": "string | null",
      "url": "string | null"
    }
  ],
  "achievements": [
    { "text": "string" }
  ]
}`;

export function getLlmConfigFromEnv(): LlmConfig {
  const providerRaw = (process.env.LLM_PROVIDER || "gemini").toLowerCase();
  const provider =
    providerRaw === "openai" || providerRaw === "anthropic"
      ? providerRaw
      : "gemini";

  const apiKey = process.env.LLM_API_KEY || "";
  const defaultModel =
    provider === "gemini"
      ? "gemini-2.5-flash"
      : provider === "openai"
      ? "gpt-4o-mini"
      : "claude-3-5-haiku-latest";

  return {
    provider,
    apiKey,
    model: process.env.LLM_MODEL || defaultModel,
  };
}

export function createDefaultLlmCompleter(config: LlmConfig): LlmCompleter {
  return async (systemPrompt: string, userPrompt: string): Promise<string> => {
    if (!config.apiKey) {
      throw new Error(
        "LLM_API_KEY is not configured. Set LLM_API_KEY in your .env file to parse resumes with an LLM."
      );
    }

    if (config.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.model
      )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Gemini API error (${res.status}): ${text}`);
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      return json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    }

    if (config.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${text}`);
      }

      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return json.choices?.[0]?.message?.content ?? "";
    }

    // Anthropic
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 4096,
        temperature: 0.1,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Anthropic API error (${res.status}): ${text}`);
    }

    const json = (await res.json()) as {
      content?: Array<{ text?: string }>;
    };
    return json.content?.[0]?.text ?? "";
  };
}

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function parseAndValidate(rawResponse: string):
  | { ok: true; data: PortfolioData }
  | { ok: false; error: string } {
  try {
    const cleaned = stripCodeFences(rawResponse);
    const json = JSON.parse(cleaned);
    const validated = PortfolioDataSchema.safeParse(json);
    if (!validated.success) {
      const issueSummary = validated.error.issues
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; ");
      return { ok: false, error: `Schema validation failed: ${issueSummary}` };
    }
    return { ok: true, data: sanitizePortfolioData(validated.data) };
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON output: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }
}

/**
 * Extracts structured PortfolioData from raw resume text using the configured LLM.
 * Retries ONCE on invalid JSON or Zod validation failure with the error appended.
 */
export async function extractStructuredPortfolio(
  rawText: string,
  completer?: LlmCompleter
): Promise<PortfolioData> {
  const config = getLlmConfigFromEnv();
  if (!completer && !config.apiKey) {
    return parseResumeTextFallback(rawText);
  }

  const runLlm = completer ?? createDefaultLlmCompleter(config);

  const basePrompt = `Resume text:\n"""\n${rawText}\n"""`;
  const firstResponse = await runLlm(SYSTEM_PROMPT, basePrompt);
  const firstResult = parseAndValidate(firstResponse);

  if (firstResult.ok) {
    return firstResult.data;
  }

  // Retry once with the validation error appended
  const retryPrompt = `${basePrompt}\n\nYour previous output was invalid:\n${firstResult.error}\n\nPlease fix the JSON and return ONLY valid JSON matching the schema.`;
  const secondResponse = await runLlm(SYSTEM_PROMPT, retryPrompt);
  const secondResult = parseAndValidate(secondResponse);

  if (secondResult.ok) {
    return secondResult.data;
  }

  throw new Error(
    `LLM extraction failed after retry. ${secondResult.error}`
  );
}
