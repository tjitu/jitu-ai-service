import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ExternalVideoProvider } from "./external-video.provider";
import { MockImageProvider } from "./mock-image.provider";
import { MockQuestionReviewProvider } from "./mock-question-review.provider";
import { MockQuestionProvider } from "./mock-question.provider";
import { MockVideoProvider } from "./mock-video.provider";
import { OpenAIImageProvider } from "./openai-image.provider";
import { OpenAIQuestionReviewProvider } from "./openai-question-review.provider";
import { OpenAIQuestionProvider } from "./openai-question.provider";
import {
  IMAGE_PROVIDER,
  QUESTION_PROVIDER,
  QUESTION_REVIEW_PROVIDER,
  VIDEO_PROVIDER,
} from "./provider.tokens";

@Module({
  providers: [
    MockQuestionProvider,
    MockQuestionReviewProvider,
    MockImageProvider,
    MockVideoProvider,
    OpenAIQuestionProvider,
    OpenAIQuestionReviewProvider,
    OpenAIImageProvider,
    ExternalVideoProvider,
    {
      provide: QUESTION_PROVIDER,
      inject: [ConfigService, MockQuestionProvider, OpenAIQuestionProvider],
      useFactory: (
        configService: ConfigService,
        mockProvider: MockQuestionProvider,
        openAiProvider: OpenAIQuestionProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : mockProvider,
    },
    {
      provide: QUESTION_REVIEW_PROVIDER,
      inject: [
        ConfigService,
        MockQuestionReviewProvider,
        OpenAIQuestionReviewProvider,
      ],
      useFactory: (
        configService: ConfigService,
        mockProvider: MockQuestionReviewProvider,
        openAiProvider: OpenAIQuestionReviewProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : mockProvider,
    },
    {
      provide: IMAGE_PROVIDER,
      inject: [ConfigService, MockImageProvider, OpenAIImageProvider],
      useFactory: (
        configService: ConfigService,
        mockProvider: MockImageProvider,
        openAiProvider: OpenAIImageProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : mockProvider,
    },
    {
      provide: VIDEO_PROVIDER,
      inject: [ConfigService, MockVideoProvider, ExternalVideoProvider],
      useFactory: (
        configService: ConfigService,
        mockProvider: MockVideoProvider,
        externalProvider: ExternalVideoProvider,
      ) =>
        configService.get("AI_PROVIDER") === "external"
          ? externalProvider
          : mockProvider,
    },
  ],
  exports: [
    QUESTION_PROVIDER,
    QUESTION_REVIEW_PROVIDER,
    IMAGE_PROVIDER,
    VIDEO_PROVIDER,
  ],
})
export class ProvidersModule {}
