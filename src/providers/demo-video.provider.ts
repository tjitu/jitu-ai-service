import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  GeneratedAsset,
  VideoGenerationInput,
  VideoProvider,
} from "./interfaces";

@Injectable()
export class DemoVideoProvider implements VideoProvider {
  constructor(private readonly configService: ConfigService) {}

  async generateSolutionVideo(
    input: VideoGenerationInput,
  ): Promise<GeneratedAsset> {
    const mode = this.configService.get("DEMO_ASSET_MODE") || "placeholder";
    const secureUrl =
      mode === "placeholder"
        ? "https://res.cloudinary.com/demo/video/upload/dog.mp4"
        : `demo://video/${input.draftId}`;

    return {
      provider: "demo",
      sourceUrl: secureUrl,
      secureUrl,
      publicId: `demo/solutions/${input.draftId}`,
      resourceType: "video",
      format: "mp4",
      bytes: 1850000,
      duration: 24,
      width: 1280,
      height: 720,
      metadata: {
        mode,
        strategy: input.strategy || "SLIDES_TTS",
        prompt: input.prompt,
        demo: true,
      },
      usage: {
        provider: "demo",
        model: "demo-video-placeholder-v1",
        operation: "video_generation",
        promptTokens: 180,
        completionTokens: 0,
        totalTokens: 180,
        costUsd: input.strategy === "AI_VIDEO" ? 0.065 : 0.024,
        metadata: { demo: true, mode, strategy: input.strategy },
      },
    };
  }
}
