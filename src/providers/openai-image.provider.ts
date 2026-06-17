import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CloudinaryService } from "../cloudinary/cloudinary.service";
import {
  AssetGenerationInput,
  GeneratedAsset,
  ImageProvider,
} from "./interfaces";
import { OpenAIClient } from "./openai-client";
import { estimateOpenAICostUsd } from "./openai-usage";

@Injectable()
export class OpenAIImageProvider implements ImageProvider {
  constructor(
    private readonly configService: ConfigService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async generateQuestionImage(
    input: AssetGenerationInput,
  ): Promise<GeneratedAsset> {
    const model =
      this.configService.get("OPENAI_IMAGE_MODEL") || "gpt-image-1-mini";
    const prompt = [
      input.prompt ||
        `Buat ilustrasi edukatif untuk soal ${input.subject} topik ${input.topic}.`,
      "Style: clean educational diagram, no brand logo, no copyrighted characters, suitable for Indonesian tryout question.",
      `Question context: ${input.content}`,
    ].join("\n");
    const client = new OpenAIClient(
      this.configService.get("OPENAI_API_KEY") || "",
    );

    const response = await client.generateImage({
      model,
      prompt,
      size: this.configService.get("OPENAI_IMAGE_SIZE") || "1024x1024",
      quality: this.configService.get("OPENAI_IMAGE_QUALITY") || "low",
      output_format: this.configService.get("OPENAI_IMAGE_FORMAT") || "png",
    });

    if (!response.b64Json && !response.url) {
      throw new InternalServerErrorException(
        "OpenAI image response was empty.",
      );
    }

    const uploaded = response.b64Json
      ? await this.cloudinaryService.uploadBuffer(
          Buffer.from(response.b64Json, "base64"),
          { folder: "jitu-ai/questions", resourceType: "image" },
        )
      : await this.cloudinaryService.uploadRemoteUrl(response.url || "", {
          folder: "jitu-ai/questions",
          resourceType: "image",
        });

    return {
      provider: "openai",
      sourceUrl: response.url,
      secureUrl: uploaded.secureUrl,
      publicId: uploaded.publicId,
      resourceType: "image",
      format: uploaded.format,
      bytes: uploaded.bytes,
      width: uploaded.width,
      height: uploaded.height,
      metadata: {
        prompt,
        model,
        cloudinary: uploaded.raw,
        openai: response.raw,
      },
      usage: {
        provider: "openai",
        model,
        operation: "image_generation",
        promptTokens: response.usage.inputTokens,
        completionTokens: response.usage.outputTokens,
        totalTokens: response.usage.totalTokens,
        costUsd: estimateOpenAICostUsd(
          this.configService,
          response.usage,
          "image",
        ),
        metadata: {
          draftId: input.draftId,
          size: this.configService.get("OPENAI_IMAGE_SIZE") || "1024x1024",
        },
      },
    };
  }
}
