import "server-only";

/**
 * Minimal Groq vision wrapper — OpenAI-compatible REST.
 *
 * Free key: https://console.groq.com/keys
 *
 * Env:
 *   GROQ_API_KEY               required
 *   GROQ_VISION_MODEL          optional (default: llama-3.2-11b-vision-preview)
 */

const VISION_FALLBACKS = [
  process.env.GROQ_VISION_MODEL,
  // Llama 4 vision models (current — Llama 3.2 vision was deprecated 2025).
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "meta-llama/llama-4-maverick-17b-128e-instruct",
  // Legacy preview names — kept as last-resort.
  "llama-3.2-11b-vision-preview",
  "llama-3.2-90b-vision-preview",
].filter(Boolean) as string[];

const CHAT_FALLBACKS = [
  process.env.GROQ_CHAT_MODEL,
  "llama-3.3-70b-versatile",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-3.1-8b-instant",
].filter(Boolean) as string[];

function key() {
  return process.env.GROQ_API_KEY ?? "";
}

export class GroqError extends Error {
  status: number;
  model: string;
  constructor(message: string, status: number, model: string) {
    super(message);
    this.name = "GroqError";
    this.status = status;
    this.model = model;
  }
}

export interface GroqVisionInput {
  base64: string;
  mediaType:
    | "image/png"
    | "image/jpeg"
    | "image/webp"
    | "image/gif"
    | "application/pdf";
  systemPrompt: string;
  userPrompt: string;
}

async function groqChatCompletion(
  models: string[],
  messages: any[],
  opts: { json?: boolean; maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const apiKey = key();
  if (!apiKey) {
    throw new GroqError(
      "GROQ_API_KEY is not configured. Get a free key at https://console.groq.com/keys and add it to .env.",
      500,
      "(unset)",
    );
  }

  const tried = new Set<string>();
  let lastErr: GroqError | null = null;

  for (const model of models) {
    if (tried.has(model)) continue;
    tried.add(model);

    const body: any = {
      model,
      messages,
      temperature: opts.temperature ?? 0,
      max_tokens: opts.maxTokens ?? 2048,
    };
    if (opts.json) body.response_format = { type: "json_object" };

    try {
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(45_000),
        },
      );

      if (!res.ok) {
        const text = await res.text();
        const retryable = res.status === 404 || res.status === 400;
        console.error(
          `[groq] model=${model} HTTP ${res.status}: ${text.slice(0, 240)}`,
        );
        lastErr = new GroqError(
          `Groq ${model} HTTP ${res.status}: ${text.slice(0, 400)}`,
          res.status,
          model,
        );
        if (!retryable) break;
        continue;
      }

      const json: any = await res.json();
      const text = json?.choices?.[0]?.message?.content ?? "";
      if (!text) {
        lastErr = new GroqError(
          `Groq ${model} returned empty content`,
          200,
          model,
        );
        continue;
      }
      return text;
    } catch (err: any) {
      console.error(`[groq] model=${model} threw:`, err?.message ?? err);
      lastErr = new GroqError(
        err?.message ?? "Groq network/timeout error",
        err?.status ?? 500,
        model,
      );
    }
  }

  throw lastErr ?? new GroqError("Groq call failed", 500, "(unknown)");
}

export function groqVision(input: GroqVisionInput): Promise<string> {
  // Groq vision models accept OpenAI-style image_url with a data: URI.
  // PDFs are not supported by these models — caller should rasterize first.
  const dataUri = `data:${input.mediaType};base64,${input.base64}`;
  return groqChatCompletion(
    VISION_FALLBACKS,
    [
      // The vision-preview models don't support system messages reliably,
      // so we fold the system prompt into the user turn.
      {
        role: "user",
        content: [
          { type: "text", text: input.systemPrompt + "\n\n" + input.userPrompt },
          { type: "image_url", image_url: { url: dataUri } },
        ],
      },
    ],
    { json: true },
  );
}

export interface GroqChatInput {
  systemPrompt: string;
  history: { role: "user" | "assistant"; content: string }[];
  question: string;
  maxOutputTokens?: number;
}

export function groqChat(input: GroqChatInput): Promise<string> {
  const messages = [
    { role: "system", content: input.systemPrompt },
    ...input.history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: input.question },
  ];
  return groqChatCompletion(CHAT_FALLBACKS, messages, {
    maxTokens: input.maxOutputTokens ?? 800,
    temperature: 0.2,
  });
}

export function isRateLimited(err: any) {
  return err?.status === 429;
}

export function isAuthError(err: any) {
  const msg = String(err?.message ?? "");
  return (
    err?.status === 401 ||
    err?.status === 403 ||
    /api[_ ]?key/i.test(msg) ||
    /invalid/i.test(msg)
  );
}
