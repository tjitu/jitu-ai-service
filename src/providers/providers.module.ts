import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { ExternalVideoProvider } from "./external-video.provider";
import { DemoImageProvider } from "./demo-image.provider";
import { DemoQuestionReviewProvider } from "./demo-question-review.provider";
import { DemoQuestionProvider } from "./demo-question.provider";
import { DemoVideoProvider } from "./demo-video.provider";
import { OpenAIImageProvider } from "./openai-image.provider";
import { OpenAIQuestionReviewProvider } from "./openai-question-review.provider";
import { OpenAIQuestionProvider } from "./openai-question.provider";
import { OpenAIVideoProvider } from "./openai-video.provider";
import {
  IMAGE_PROVIDER,
  QUESTION_PROVIDER,
  QUESTION_REVIEW_PROVIDER,
  VIDEO_PROVIDER,
} from "./provider.tokens";

@Module({
  imports: [CloudinaryModule],
  providers: [
    DemoQuestionProvider,
    DemoQuestionReviewProvider,
    DemoImageProvider,
    DemoVideoProvider,
    OpenAIQuestionProvider,
    OpenAIQuestionReviewProvider,
    OpenAIImageProvider,
    OpenAIVideoProvider,
    ExternalVideoProvider,
    {
      provide: QUESTION_PROVIDER,
      inject: [ConfigService, DemoQuestionProvider, OpenAIQuestionProvider],
      useFactory: (
        configService: ConfigService,
        demoProvider: DemoQuestionProvider,
        openAiProvider: OpenAIQuestionProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : demoProvider,
    },
    {
      provide: QUESTION_REVIEW_PROVIDER,
      inject: [
        ConfigService,
        DemoQuestionReviewProvider,
        OpenAIQuestionReviewProvider,
      ],
      useFactory: (
        configService: ConfigService,
        demoProvider: DemoQuestionReviewProvider,
        openAiProvider: OpenAIQuestionReviewProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : demoProvider,
    },
    {
      provide: IMAGE_PROVIDER,
      inject: [ConfigService, DemoImageProvider, OpenAIImageProvider],
      useFactory: (
        configService: ConfigService,
        demoProvider: DemoImageProvider,
        openAiProvider: OpenAIImageProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : demoProvider,
    },
    {
      provide: VIDEO_PROVIDER,
      inject: [
        ConfigService,
        DemoVideoProvider,
        ExternalVideoProvider,
        OpenAIVideoProvider,
      ],
      useFactory: (
        configService: ConfigService,
        demoProvider: DemoVideoProvider,
        externalProvider: ExternalVideoProvider,
        openAiProvider: OpenAIVideoProvider,
      ) =>
        configService.get("AI_PROVIDER") === "openai"
          ? openAiProvider
          : configService.get("AI_PROVIDER") === "external"
            ? externalProvider
            : demoProvider,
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
