import "server-only";
import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

export function anthropic(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to your .env file.",
    );
  }
  _client = new Anthropic({ apiKey });
  return _client;
}

export const VISION_MODEL =
  process.env.ANTHROPIC_VISION_MODEL ?? "claude-opus-4-7";
export const CHAT_MODEL =
  process.env.ANTHROPIC_CHAT_MODEL ?? "claude-sonnet-4-6";
