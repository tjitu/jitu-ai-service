import { Injectable, NotImplementedException } from "@nestjs/common";
import {
  GeneratedAsset,
  VideoGenerationInput,
  VideoProvider,
} from "./interfaces";

@Injectable()
export class ExternalVideoProvider implements VideoProvider {
  async generateSolutionVideo(
    _input: VideoGenerationInput,
  ): Promise<GeneratedAsset> {
    throw new NotImplementedException(
      "ExternalVideoProvider is scaffolded but not configured yet. Use AI_PROVIDER=demo for demo mode.",
    );
  }
}
