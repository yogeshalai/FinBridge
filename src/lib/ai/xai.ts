import "server-only";

/**
 * xAI (Grok) — OpenAI-compatible REST API.
 *
 * Free credits: https://console.x.ai/ (sign-up usually grants
 * $25 / month in free credits; verify your current allowance).
 *
 * Env:
 *   XAI_API_KEY              required (starts with "xai-")
 *   XAI_VISION_MODEL         optional (default: grok-2-vision-1212)
 *   XAI_CHAT_MODEL           optional (default: grok-2-1212)
 */

const VISION_FALLBACKS = [
  process.env.XAI_VISION_MODEL,
  "grok-2-vision-1212",
  "grok-vision-beta",
].filter(Boolean) as string[];

const CHAT_FALLBACKS = [
  process.env.XAI_CHAT_MODEL,
  "grok-2-1212",
  "grok-beta",
].filter(Boolean) as string[];

function key() {
  return process.env.XAI_API_KEY ?? "";
}

export class XAIError extends Error {
  status: number;
  model: string;
  constructor(message: string, status: number, model: string) {
    super(message);
    this.name = "XAIError";
    this.status = status;
    this.model = model;
  }
}

export interface XAIVisionInput {
  base64: string;
  mediaType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  systemPrompt: string;
  userPrompt: string;
}

async function xaiChatCompletion(
  models: string[],
  messages: any[],
  opts: { json?: boolean; maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const apiKey = key();
  if (!apiKey) {
    throw new XAIError(
      "XAI_API_KEY is not configured. Get a key at https://console.x.ai/ and add it to .env.",
      500,
      "(unset)",
    );
  }

  const tried = new Set<string>();
  let lastErr: XAIError | null = null;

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
      const res = await fetch("https://api.x.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(45_000),
      });

      if (!res.ok) {
        const text = await res.text();
        const retryable = res.status === 404 || res.status === 400;
        console.error(
          `[xai] model=${model} HTTP ${res.status}: ${text.slice(0, 240)}`,
        );
        lastErr = new XAIError(
          `xAI ${model} HTTP ${res.status}: ${text.slice(0, 400)}`,
          res.status,
          model,
        );
        if (!retryable) break;
        continue;
      }

      const json: any = await res.json();
      const text = json?.choices?.[0]?.message?.content ?? "";
      if (!text) {
        lastErr = new XAIError(
          `xAI ${model} returned empty content`,
          200,
          model,
        );
        continue;
      }
      return text;
    } catch (err: any) {
      console.error(`[xai] model=${model} threw:`, err?.message ?? err);
      lastErr = new XAIError(
        err?.message ?? "xAI network/timeout error",
        err?.status ?? 500,
        model,
      );
    }
  }

  throw lastErr ?? new XAIError("xAI call failed", 500, "(unknown)");
}

export function xaiVision(input: XAIVisionInput): Promise<string> {
  const dataUri = `data:${input.mediaType};base64,${input.base64}`;
  return xaiChatCompletion(
    VISION_FALLBACKS,
    [
      { role: "system", content: input.systemPrompt },
      {
        role: "user",
        content: [
          { type: "text", text: input.userPrompt },
          { type: "image_url", image_url: { url: dataUri } },
        ],
      },
    ],
    { json: true },
  );
}

export interface XAIChatInput {
  systemPrompt: string;
  history: { role: "user" | "assistant"; content: string }[];
  question: string;
  maxOutputTokens?: number;
}

export function xaiChat(input: XAIChatInput): Promise<string> {
  return xaiChatCompletion(
    CHAT_FALLBACKS,
    [
      { role: "system", content: input.systemPrompt },
      ...input.history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: input.question },
    ],
    { maxTokens: input.maxOutputTokens ?? 800, temperature: 0.2 },
  );
}
