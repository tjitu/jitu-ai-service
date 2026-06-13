import { Injectable, NotImplementedException } from "@nestjs/common";
import {
  AssetGenerationInput,
  GeneratedAsset,
  ImageProvider,
} from "./interfaces";

@Injectable()
export class OpenAIImageProvider implements ImageProvider {
  async generateQuestionImage(
    _input: AssetGenerationInput,
  ): Promise<GeneratedAsset> {
    throw new NotImplementedException(
      "OpenAIImageProvider is scaffolded but not configured yet. Use AI_PROVIDER=mock for demo mode.",
    );
  }
}
