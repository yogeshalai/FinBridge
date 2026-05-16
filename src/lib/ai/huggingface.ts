import "server-only";

/**
 * Hugging Face Inference Providers — OpenAI-compatible router.
 *
 * Free token: https://huggingface.co/settings/tokens (a "Read" or
 * "Inference" scope is enough). The router auto-routes the model to
 * whichever provider supports it (Together, Fireworks, Sambanova, etc.).
 *
 * Env:
 *   HF_TOKEN (or HUGGINGFACE_TOKEN)   required
 *   HF_VISION_MODEL                   optional (default below)
 *   HF_CHAT_MODEL                     optional
 */

const VISION_FALLBACKS = [
  process.env.HF_VISION_MODEL,
  "meta-llama/Llama-3.2-11B-Vision-Instruct",
  "Qwen/Qwen2-VL-7B-Instruct",
  "meta-llama/Llama-3.2-90B-Vision-Instruct",
].filter(Boolean) as string[];

const CHAT_FALLBACKS = [
  process.env.HF_CHAT_MODEL,
  "meta-llama/Llama-3.3-70B-Instruct",
  "Qwen/Qwen2.5-72B-Instruct",
  "mistralai/Mistral-7B-Instruct-v0.3",
].filter(Boolean) as string[];

function token() {
  return process.env.HF_TOKEN ?? process.env.HUGGINGFACE_TOKEN ?? "";
}

export class HuggingFaceError extends Error {
  status: number;
  model: string;
  constructor(message: string, status: number, model: string) {
    super(message);
    this.name = "HuggingFaceError";
    this.status = status;
    this.model = model;
  }
}

export interface HFVisionInput {
  base64: string;
  mediaType: "image/png" | "image/jpeg" | "image/webp" | "image/gif";
  systemPrompt: string;
  userPrompt: string;
}

async function hfChatCompletion(
  models: string[],
  messages: any[],
  opts: { json?: boolean; maxTokens?: number; temperature?: number } = {},
): Promise<string> {
  const apiToken = token();
  if (!apiToken) {
    throw new HuggingFaceError(
      "HF_TOKEN is not configured. Get a free token at https://huggingface.co/settings/tokens and add it to .env.",
      500,
      "(unset)",
    );
  }

  const tried = new Set<string>();
  let lastErr: HuggingFaceError | null = null;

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
        "https://router.huggingface.co/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${apiToken}`,
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(60_000),
        },
      );

      if (!res.ok) {
        const text = await res.text();
        const retryable =
          res.status === 404 || res.status === 400 || res.status === 503;
        console.error(
          `[hf] model=${model} HTTP ${res.status}: ${text.slice(0, 240)}`,
        );
        lastErr = new HuggingFaceError(
          `HF ${model} HTTP ${res.status}: ${text.slice(0, 400)}`,
          res.status,
          model,
        );
        if (!retryable) break;
        continue;
      }

      const json: any = await res.json();
      const text = json?.choices?.[0]?.message?.content ?? "";
      if (!text) {
        lastErr = new HuggingFaceError(
          `HF ${model} returned empty content`,
          200,
          model,
        );
        continue;
      }
      return text;
    } catch (err: any) {
      console.error(`[hf] model=${model} threw:`, err?.message ?? err);
      lastErr = new HuggingFaceError(
        err?.message ?? "HF network/timeout error",
        err?.status ?? 500,
        model,
      );
    }
  }

  throw (
    lastErr ?? new HuggingFaceError("HF call failed", 500, "(unknown)")
  );
}

export function hfVision(input: HFVisionInput): Promise<string> {
  const dataUri = `data:${input.mediaType};base64,${input.base64}`;
  return hfChatCompletion(
    VISION_FALLBACKS,
    [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: input.systemPrompt + "\n\n" + input.userPrompt,
          },
          { type: "image_url", image_url: { url: dataUri } },
        ],
      },
    ],
    { json: true },
  );
}

export interface HFChatInput {
  systemPrompt: string;
  history: { role: "user" | "assistant"; content: string }[];
  question: string;
  maxOutputTokens?: number;
}

export function hfChat(input: HFChatInput): Promise<string> {
  return hfChatCompletion(
    CHAT_FALLBACKS,
    [
      { role: "system", content: input.systemPrompt },
      ...input.history.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: input.question },
    ],
    { maxTokens: input.maxOutputTokens ?? 800, temperature: 0.2 },
  );
}
