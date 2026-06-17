import { Inject, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import type { AssetKind } from "../../generated/prisma/client";
import { stripHtmlToText } from "../common/text";
import { PrismaService } from "../prisma.service";
import type {
  GeneratedAsset,
  ImageProvider,
  QuestionProvider,
  QuestionReviewProvider,
  VideoProvider,
} from "../providers/interfaces";
import {
  IMAGE_PROVIDER,
  QUESTION_PROVIDER,
  QUESTION_REVIEW_PROVIDER,
  VIDEO_PROVIDER,
} from "../providers/provider.tokens";
import { UsageService } from "../usage/usage.service";

interface GenerationSubtestPlan {
  subtestId: string;
  subtestName: string;
  subject: string;
  topic: string;
  totalQuestions: number;
  durationMinutes?: number;
}

@Injectable()
export class GenerationPipelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usageService: UsageService,
    @Inject(QUESTION_PROVIDER)
    private readonly questionProvider: QuestionProvider,
    @Inject(QUESTION_REVIEW_PROVIDER)
    private readonly questionReviewProvider: QuestionReviewProvider,
    @Inject(IMAGE_PROVIDER)
    private readonly imageProvider: ImageProvider,
    @Inject(VIDEO_PROVIDER)
    private readonly videoProvider: VideoProvider,
  ) {}

  async generateBatch(batchId: string, jobId: string) {
    const batch = await this.prisma.generationBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) return;

    await this.prisma.generationJob.update({
      where: { id: jobId },
      data: {
        status: "RUNNING",
        attempts: { increment: 1 },
        startedAt: new Date(),
      },
    });

    try {
      const subtestPlans = this.getSubtestPlans(batch);
      let globalOrder = 1;

      for (const plan of subtestPlans) {
        const generatedDrafts = await this.questionProvider.generateQuestions({
          batchId: batch.id,
          tryoutId: batch.tryoutId,
          subtestId: plan.subtestId,
          subtestName: plan.subtestName,
          subject: plan.subject,
          topic: plan.topic,
          difficulty: batch.difficulty,
          totalQuestions: plan.totalQuestions,
          questionTypes: batch.questionTypes,
        });

        for (const generatedDraft of generatedDrafts) {
          const activeBatch = await this.prisma.generationBatch.findUnique({
            where: { id: batch.id },
          });

          if (activeBatch?.status === "CANCELLED") {
            await this.prisma.generationJob.update({
              where: { id: jobId },
              data: { status: "CANCELLED", completedAt: new Date() },
            });
            return;
          }

          const draft = await this.prisma.questionDraft.create({
            data: {
              batchId: batch.id,
              jobId,
              order: globalOrder,
              subtestId: generatedDraft.subtestId,
              subtestName: generatedDraft.subtestName,
              type: generatedDraft.type,
              subject: generatedDraft.subject,
              topic: generatedDraft.topic,
              difficulty: generatedDraft.difficulty,
              content: generatedDraft.content,
              explanation: stripHtmlToText(generatedDraft.explanation),
              correctAnswer: generatedDraft.correctAnswer,
              options:
                generatedDraft.options as unknown as Prisma.InputJsonValue,
              points: generatedDraft.points,
              imagePrompt: generatedDraft.imagePrompt,
              videoPrompt: generatedDraft.videoPrompt,
              metadata: generatedDraft.rawResponse as Prisma.InputJsonValue,
            },
          });

          await this.prisma.promptLog.create({
            data: {
              batchId: batch.id,
              draftId: draft.id,
              provider: generatedDraft.usage.provider,
              operation: "question_generation",
              prompt: generatedDraft.prompt,
              response: generatedDraft.rawResponse as Prisma.InputJsonValue,
            },
          });

          await this.usageService.createUsage(generatedDraft.usage, {
            batchId: batch.id,
            draftId: draft.id,
            jobId,
          });

          if (batch.includeImages) {
            const image = await this.imageProvider.generateQuestionImage({
              batchId: batch.id,
              draftId: draft.id,
              subject: draft.subject,
              topic: draft.topic,
              prompt: draft.imagePrompt || undefined,
              content: draft.content,
            });
            await this.createAsset(batch.id, draft.id, jobId, "IMAGE", image);
          }

          if (batch.includeVideos) {
            const video = await this.videoProvider.generateSolutionVideo({
              batchId: batch.id,
              draftId: draft.id,
              subject: draft.subject,
              topic: draft.topic,
              prompt: draft.videoPrompt || undefined,
              content: draft.content,
              strategy: batch.videoStrategy,
            });
            await this.createAsset(batch.id, draft.id, jobId, "VIDEO", video);
          }

          await this.reviewDraft(batch.id, draft.id, jobId);

          await this.prisma.generationBatch.update({
            where: { id: batch.id },
            data: { completedCount: { increment: 1 } },
          });

          globalOrder += 1;
        }
      }

      await this.prisma.generationJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });

      const [approvedCount, rejectedCount] = await Promise.all([
        this.prisma.questionDraft.count({
          where: { batchId: batch.id, status: "APPROVED" },
        }),
        this.prisma.questionDraft.count({
          where: { batchId: batch.id, status: "REJECTED" },
        }),
      ]);

      await this.prisma.generationBatch.update({
        where: { id: batch.id },
        data: {
          status: "COMPLETED",
          approvedCount,
          rejectedCount,
          completedAt: new Date(),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";

      await this.prisma.generationJob.update({
        where: { id: jobId },
        data: {
          status: "FAILED",
          error: message,
          completedAt: new Date(),
        },
      });

      await this.prisma.generationBatch.update({
        where: { id: batch.id },
        data: {
          status: "FAILED",
          failedCount: { increment: 1 },
          completedAt: new Date(),
          metadata: {
            error: message,
          },
        },
      });

      throw error;
    }
  }

  private async createAsset(
    batchId: string,
    draftId: string,
    jobId: string,
    kind: AssetKind,
    asset: GeneratedAsset,
  ) {
    const savedAsset = await this.prisma.asset.create({
      data: {
        draftId,
        kind,
        provider: asset.provider,
        status: "UPLOADED",
        sourceUrl: asset.sourceUrl,
        publicId: asset.publicId,
        secureUrl: asset.secureUrl,
        resourceType: asset.resourceType,
        format: asset.format,
        bytes: asset.bytes,
        duration: asset.duration,
        width: asset.width,
        height: asset.height,
        metadata: asset.metadata as Prisma.InputJsonValue | undefined,
      },
    });

    await this.prisma.questionDraft.update({
      where: { id: draftId },
      data:
        kind === "IMAGE"
          ? { imageAssetId: savedAsset.id }
          : { videoAssetId: savedAsset.id },
    });

    await this.usageService.createUsage(asset.usage, {
      batchId,
      draftId,
      jobId,
    });
  }

  private async reviewDraft(batchId: string, draftId: string, jobId: string) {
    const draft = await this.prisma.questionDraft.findUnique({
      where: { id: draftId },
    });

    if (!draft) return;

    const review = await this.questionReviewProvider.reviewQuestion({
      batchId,
      draftId,
      order: draft.order,
      subtestName: draft.subtestName,
      type: draft.type,
      subject: draft.subject,
      topic: draft.topic,
      difficulty: draft.difficulty,
      content: draft.content,
      explanation: draft.explanation,
      correctAnswer: draft.correctAnswer,
      options: draft.options as unknown as {
        label: string;
        content: string;
        isCorrect: boolean;
        order: number;
      }[],
    });

    await this.prisma.promptLog.create({
      data: {
        batchId,
        draftId,
        provider: review.usage.provider,
        operation: "question_review",
        prompt: review.prompt,
        response: review.rawResponse as Prisma.InputJsonValue,
      },
    });

    await this.usageService.createUsage(review.usage, {
      batchId,
      draftId,
      jobId,
    });

    await this.prisma.questionDraft.update({
      where: { id: draftId },
      data: {
        status: review.approved ? "APPROVED" : "REJECTED",
        qcNotes: review.qcNotes,
        metadata: {
          ...(draft.metadata && typeof draft.metadata === "object"
            ? (draft.metadata as Record<string, unknown>)
            : {}),
          aiReview: review.rawResponse,
        } as Prisma.InputJsonValue,
      },
    });
  }

  private getSubtestPlans(batch: {
    subtestId: string;
    subtestName: string;
    subject: string;
    topic: string;
    totalQuestions: number;
    metadata: Prisma.JsonValue | null;
  }): GenerationSubtestPlan[] {
    const metadata = batch.metadata;

    if (metadata && typeof metadata === "object" && !Array.isArray(metadata)) {
      const plans = (metadata as { subtestPlans?: GenerationSubtestPlan[] })
        .subtestPlans;

      if (Array.isArray(plans) && plans.length > 0) {
        return plans.map((plan) => ({
          subtestId: String(plan.subtestId),
          subtestName: String(plan.subtestName),
          subject: String(plan.subject),
          topic: String(plan.topic),
          totalQuestions: Number(plan.totalQuestions),
          durationMinutes: plan.durationMinutes
            ? Number(plan.durationMinutes)
            : undefined,
        }));
      }
    }

    return [
      {
        subtestId: batch.subtestId,
        subtestName: batch.subtestName,
        subject: batch.subject,
        topic: batch.topic,
        totalQuestions: batch.totalQuestions,
      },
    ];
  }
}
