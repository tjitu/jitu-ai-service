import { Injectable, NotImplementedException } from "@nestjs/common";
import {
  QuestionReviewInput,
  QuestionReviewProvider,
  QuestionReviewResult,
} from "./interfaces";

@Injectable()
export class OpenAIQuestionReviewProvider implements QuestionReviewProvider {
  async reviewQuestion(
    _input: QuestionReviewInput,
  ): Promise<QuestionReviewResult> {
    throw new NotImplementedException(
      "OpenAIQuestionReviewProvider is scaffolded but not configured yet. Use AI_PROVIDER=mock for demo mode.",
    );
  }
}
