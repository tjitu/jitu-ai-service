import { ConfigService } from "@nestjs/config";
import { OpenAIUsage } from "./openai-client";

export function estimateOpenAICostUsd(
  configService: ConfigService,
  usage: OpenAIUsage,
  type: "text" | "image",
) {
  if (type === "image") {
    const perImage = Number(configService.get("OPENAI_IMAGE_COST_USD") || 0);
    return Number(perImage.toFixed(6));
  }

  const inputPerMillion = Number(
    configService.get("OPENAI_TEXT_INPUT_COST_PER_1M") || 0,
  );
  const outputPerMillion = Number(
    configService.get("OPENAI_TEXT_OUTPUT_COST_PER_1M") || 0,
  );
  const cost =
    (usage.inputTokens / 1_000_000) * inputPerMillion +
    (usage.outputTokens / 1_000_000) * outputPerMillion;

  return Number(cost.toFixed(6));
}
