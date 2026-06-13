import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  AssetGenerationInput,
  GeneratedAsset,
  ImageProvider,
} from "./interfaces";

@Injectable()
export class DemoImageProvider implements ImageProvider {
  constructor(private readonly configService: ConfigService) {}

  async generateQuestionImage(
    input: AssetGenerationInput,
  ): Promise<GeneratedAsset> {
    const mode = this.configService.get("DEMO_ASSET_MODE") || "placeholder";
    const text = encodeURIComponent(`${input.subject} - ${input.topic}`);
    const secureUrl =
      mode === "placeholder"
        ? `https://placehold.co/1200x675/1A7BFF/FFFFFF.png?text=${text}`
        : `demo://image/${input.draftId}`;

    return {
      provider: "demo",
      sourceUrl: secureUrl,
      secureUrl,
      publicId: `demo/questions/${input.draftId}`,
      resourceType: "image",
      format: "png",
      bytes: 184000,
      width: 1200,
      height: 675,
      metadata: {
        mode,
        prompt: input.prompt,
        demo: true,
      },
      usage: {
        provider: "demo",
        model: "demo-image-placeholder-v1",
        operation: "image_generation",
        promptTokens: 120,
        completionTokens: 0,
        totalTokens: 120,
        costUsd: 0.008,
        metadata: { demo: true, mode },
      },
    };
  }
}
