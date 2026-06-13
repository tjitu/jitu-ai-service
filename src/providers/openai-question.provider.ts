import { Injectable, NotImplementedException } from "@nestjs/common";
import {
  GeneratedQuestionDraft,
  QuestionGenerationInput,
  QuestionProvider,
} from "./interfaces";

@Injectable()
export class OpenAIQuestionProvider implements QuestionProvider {
  async generateQuestions(
    _input: QuestionGenerationInput,
  ): Promise<GeneratedQuestionDraft[]> {
    throw new NotImplementedException(
      "OpenAIQuestionProvider is scaffolded but not configured yet. Use AI_PROVIDER=mock for demo mode.",
    );
  }
}
