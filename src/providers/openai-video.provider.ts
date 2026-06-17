import { Injectable, NotImplementedException } from "@nestjs/common";
import {
  GeneratedAsset,
  VideoGenerationInput,
  VideoProvider,
} from "./interfaces";

@Injectable()
export class OpenAIVideoProvider implements VideoProvider {
  async generateSolutionVideo(
    _input: VideoGenerationInput,
  ): Promise<GeneratedAsset> {
    throw new NotImplementedException(
      "OpenAI video generation is not enabled for production yet. Disable includeVideos or configure a production video provider.",
    );
  }
}
