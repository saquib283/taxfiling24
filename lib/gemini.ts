import prisma from "@/lib/prisma";

export const GEMINI_ADMIN_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
] as const;

export const GEMINI_CHAT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
] as const;

const PLACEHOLDER_KEYS = new Set(["KWEFK"]);
const RETRYABLE_STATUSES = new Set([404, 429, 500, 503]);

export type GeminiPart = {
  text?: unknown;
  thought?: unknown;
};

export type GeminiContent = {
  role: "user" | "model";
  parts: Array<{ text: string }>;
};

export type GeminiCallResult =
  | {
      ok: true;
      text: string;
      model: string;
      finishReason?: string;
      data: any;
    }
  | {
      ok: false;
      httpStatus: number;
      upstreamStatus?: number;
      error: string;
      userMessage: string;
      model?: string;
    };

export function isConfiguredGeminiKey(value?: string | null): boolean {
  const trimmed = (value || "").trim();
  return trimmed.length > 0 && !PLACEHOLDER_KEYS.has(trimmed);
}

/**
 * Resolves the active Gemini API key from DB settings, falling back to GEMINI_API_KEY env.
 * Ignores empty strings and known placeholder values.
 */
export async function getGeminiApiKey(): Promise<string> {
  const setting = await prisma.setting.findUnique({ where: { key: "GEMINI_API_KEY" } });
  const dbKey = setting?.value?.trim() || "";
  if (isConfiguredGeminiKey(dbKey)) {
    return dbKey;
  }

  const envKey = process.env.GEMINI_API_KEY?.trim() || "";
  return isConfiguredGeminiKey(envKey) ? envKey : "";
}

/**
 * Extracts only non-thought text parts from a Gemini generateContent response.
 * Prevents leaking internal reasoning tokens if a thinking model is used as fallback.
 */
export function extractGeminiText(data: any): string {
  const parts: GeminiPart[] = Array.isArray(data?.candidates?.[0]?.content?.parts)
    ? data.candidates[0].content.parts
    : [];

  return parts
    .filter((p) => typeof p?.text === "string" && !p.thought)
    .map((p) => p.text as string)
    .join("")
    .trim();
}

/**
 * Calls Gemini generateContent with ordered model fallbacks, per-attempt timeouts,
 * and an overall wall-clock budget so requests finish before reverse-proxy timeouts (e.g. Nginx 60s).
 */
export async function generateGeminiText(options: {
  apiKey: string;
  models: readonly string[];
  contents: GeminiContent[];
  systemInstruction: string;
  generationConfig: Record<string, unknown>;
  perAttemptTimeoutMs?: number;
  totalBudgetMs?: number;
  logPrefix?: string;
}): Promise<GeminiCallResult> {
  const {
    apiKey,
    models,
    contents,
    systemInstruction,
    generationConfig,
    perAttemptTimeoutMs = 25000,
    totalBudgetMs = 45000,
    logPrefix = "Gemini",
  } = options;

  const deadline = Date.now() + totalBudgetMs;
  let lastError = "Unable to reach Gemini AI service";
  let lastStatus: number | undefined;
  let lastModel: string | undefined;

  for (const model of models) {
    const remainingMs = deadline - Date.now();
    if (remainingMs < 1500) {
      lastError = "AI request time budget exhausted";
      break;
    }

    const attemptTimeoutMs = Math.min(perAttemptTimeoutMs, remainingMs);
    lastModel = model;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: AbortSignal.timeout(attemptTimeoutMs),
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            generationConfig,
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const finishReason: string | undefined = data?.candidates?.[0]?.finishReason;
        const text = extractGeminiText(data);

        if (!text) {
          lastError = finishReason
            ? `Empty response (finishReason: ${finishReason})`
            : "Empty response from AI model";
          lastStatus = 502;

          if (finishReason === "SAFETY" || finishReason === "RECITATION" || finishReason === "PROHIBITED_CONTENT") {
            console.warn(`[${logPrefix}] Blocked by Gemini (${model}): ${finishReason}`);
            return {
              ok: false,
              httpStatus: 502,
              upstreamStatus: response.status,
              error: lastError,
              userMessage: "AI could not generate a response for this prompt. Please rephrase and try again.",
              model,
            };
          }

          console.warn(`[${logPrefix}] ${model} returned empty text (${finishReason || "unknown"}). Trying fallback...`);
          continue;
        }

        return { ok: true, text, model, finishReason, data };
      }

      lastStatus = response.status;
      lastError = data?.error?.message || `Model ${model} returned HTTP ${response.status}`;

      if (RETRYABLE_STATUSES.has(response.status)) {
        console.warn(`[${logPrefix}] Model ${model} returned ${response.status} (${lastError}). Trying next fallback...`);
        continue;
      }

      console.error(`[${logPrefix}] Non-retryable error (${model}, HTTP ${response.status}):`, lastError);

      if (response.status === 401 || response.status === 403 || /api key/i.test(lastError)) {
        return {
          ok: false,
          httpStatus: 502,
          upstreamStatus: response.status,
          error: lastError,
          userMessage: "Gemini API key was rejected or restricted. Please verify your API key in Settings or .env.",
          model,
        };
      }

      return {
        ok: false,
        httpStatus: 502,
        upstreamStatus: response.status,
        error: lastError,
        userMessage: "AI service rejected the generation request. Please check your Gemini API configuration.",
        model,
      };
    } catch (err: any) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      lastError = isTimeout ? `Request timed out after ${attemptTimeoutMs}ms` : err?.message || "Network error";
      console.warn(`[${logPrefix}] ${model} failed (${lastError}). Trying next fallback...`);
    }
  }

  console.error(`[${logPrefix}] All models exhausted (last=${lastModel}, status=${lastStatus}):`, lastError);

  if (lastStatus === 429) {
    return {
      ok: false,
      httpStatus: 429,
      upstreamStatus: 429,
      error: lastError,
      userMessage: "AI quota or rate limit exceeded. Please wait a minute and try again.",
      model: lastModel,
    };
  }

  return {
    ok: false,
    httpStatus: 502,
    upstreamStatus: lastStatus,
    error: lastError,
    userMessage: "AI generation service is temporarily unavailable. Please try again.",
    model: lastModel,
  };
}
