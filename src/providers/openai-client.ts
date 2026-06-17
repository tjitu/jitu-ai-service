import { InternalServerErrorException } from "@nestjs/common";

export interface OpenAIUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

interface OpenAIErrorResponse {
  error?: {
    message?: string;
    type?: string;
  };
}

export class OpenAIClient {
  constructor(private readonly apiKey: string) {}

  async createResponse<T>(body: Record<string, unknown>): Promise<{
    parsed: T;
    raw: Record<string, unknown>;
    usage: OpenAIUsage;
  }> {
    const raw = await this.post<Record<string, unknown>>(
      "https://api.openai.com/v1/responses",
      body,
    );
    const text = this.extractOutputText(raw);

    try {
      return {
        parsed: JSON.parse(text) as T,
        raw,
        usage: this.extractUsage(raw),
      };
    } catch {
      throw new InternalServerErrorException(
        "OpenAI response was not valid JSON.",
      );
    }
  }

  async generateImage(body: Record<string, unknown>): Promise<{
    b64Json?: string;
    url?: string;
    raw: Record<string, unknown>;
    usage: OpenAIUsage;
  }> {
    const raw = await this.post<Record<string, unknown>>(
      "https://api.openai.com/v1/images/generations",
      body,
    );
    const data = Array.isArray(raw.data)
      ? (raw.data[0] as Record<string, unknown> | undefined)
      : undefined;

    return {
      b64Json: typeof data?.b64_json === "string" ? data.b64_json : undefined,
      url: typeof data?.url === "string" ? data.url : undefined,
      raw,
      usage: this.extractUsage(raw),
    };
  }

  private async post<T>(
    url: string,
    body: Record<string, unknown>,
  ): Promise<T> {
    if (!this.apiKey) {
      throw new InternalServerErrorException("OPENAI_API_KEY is required.");
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = (await response
        .json()
        .catch(() => ({}))) as OpenAIErrorResponse;
      throw new InternalServerErrorException(
        error.error?.message ||
          `OpenAI request failed with status ${response.status}.`,
      );
    }

    return (await response.json()) as T;
  }

  private extractOutputText(raw: Record<string, unknown>) {
    if (typeof raw.output_text === "string" && raw.output_text.trim()) {
      return raw.output_text;
    }

    const output = Array.isArray(raw.output) ? raw.output : [];

    for (const item of output) {
      const content = (item as Record<string, unknown>).content;
      if (!Array.isArray(content)) continue;

      for (const part of content) {
        const record = part as Record<string, unknown>;
        if (typeof record.text === "string" && record.text.trim()) {
          return record.text;
        }
      }
    }

    throw new InternalServerErrorException("OpenAI response text was empty.");
  }

  private extractUsage(raw: Record<string, unknown>): OpenAIUsage {
    const usage = (raw.usage || {}) as Record<string, unknown>;
    const inputTokens =
      this.asNumber(usage.input_tokens) || this.asNumber(usage.prompt_tokens);
    const outputTokens =
      this.asNumber(usage.output_tokens) ||
      this.asNumber(usage.completion_tokens);
    const totalTokens =
      this.asNumber(usage.total_tokens) || inputTokens + outputTokens;

    return { inputTokens, outputTokens, totalTokens };
  }

  private asNumber(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
  }
}
