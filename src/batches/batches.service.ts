import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { BatchStatus, Prisma } from "../../generated/prisma/client";
import { stripHtmlToText } from "../common/text";
import { PrismaService } from "../prisma.service";
import { AiQueueService } from "../queues/queues.service";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { GenerationPipelineService } from "./generation-pipeline.service";

@Injectable()
export class BatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly queueService: AiQueueService,
    private readonly pipelineService: GenerationPipelineService,
  ) {}

  async createBatch(dto: CreateBatchDto) {
    const provider = this.configService.get("AI_PROVIDER") || "demo";
    const isDemoProvider = provider === "demo";
    const totalQuestions =
      dto.subtestPlans?.reduce((sum, plan) => sum + plan.totalQuestions, 0) ||
      dto.totalQuestions;
    const title =
      dto.title || `${dto.subject} - ${dto.topic} (${dto.subtestName})`;

    return this.prisma.generationBatch.create({
      data: {
        title,
        tryoutId: dto.tryoutId,
        tryoutTitle: dto.tryoutTitle,
        subtestId: dto.subtestId,
        subtestName: dto.subtestName,
        subject: dto.subject,
        topic: dto.topic,
        difficulty: dto.difficulty,
        totalQuestions,
        requestedCount: totalQuestions,
        questionTypes: dto.questionTypes,
        includeImages: dto.includeImages ?? false,
        includeVideos: dto.includeVideos ?? false,
        videoStrategy: dto.videoStrategy,
        provider,
        metadata: {
          demo: isDemoProvider,
          demoAssetMode: this.configService.get("DEMO_ASSET_MODE") || null,
          packageMode: dto.packageMode || null,
          subtestPlans: dto.subtestPlans || null,
        } as Prisma.InputJsonValue,
      },
    });
  }

  findAll(status?: string) {
    return this.prisma.generationBatch.findMany({
      where: status ? { status: status as BatchStatus } : undefined,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            drafts: true,
            jobs: true,
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const batch = await this.prisma.generationBatch.findUnique({
      where: { id },
      include: {
        jobs: { orderBy: { queuedAt: "desc" } },
        _count: { select: { drafts: true } },
      },
    });

    if (!batch) throw new NotFoundException("Generation batch not found");
    return batch;
  }

  async start(id: string) {
    const batch = await this.findOne(id);

    if (
      ["RUNNING", "QUEUED", "COMPLETED", "PUBLISHED"].includes(batch.status)
    ) {
      throw new BadRequestException(
        `Batch cannot be started from ${batch.status}`,
      );
    }

    await this.prisma.questionDraft.deleteMany({ where: { batchId: id } });
    await this.prisma.providerUsage.deleteMany({ where: { batchId: id } });
    await this.prisma.promptLog.deleteMany({ where: { batchId: id } });

    const job = await this.prisma.generationJob.create({
      data: {
        batchId: id,
        type: "QUESTION_GENERATION",
      },
    });

    await this.prisma.generationBatch.update({
      where: { id },
      data: {
        status: "RUNNING",
        completedCount: 0,
        failedCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        publishedCount: 0,
        startedAt: new Date(),
        completedAt: null,
        cancelledAt: null,
      },
    });

    const provider = this.configService.get("AI_PROVIDER") || "demo";

    const generationMode =
      this.configService.get("AI_GENERATION_MODE") ||
      (provider === "demo" ? "sync" : "queue");

    if (generationMode === "sync") {
      await this.pipelineService.generateBatch(id, job.id);
    } else {
      await this.prisma.generationBatch.update({
        where: { id },
        data: { status: "QUEUED" },
      });
      await this.queueService.addGenerationJob({ batchId: id, jobId: job.id });
    }

    return this.findOne(id);
  }

  async cancel(id: string) {
    await this.findOne(id);

    return this.prisma.generationBatch.update({
      where: { id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
      },
    });
  }

  async getDrafts(id: string) {
    await this.findOne(id);

    const drafts = await this.prisma.questionDraft.findMany({
      where: { batchId: id },
      orderBy: { order: "asc" },
      include: {
        assets: true,
      },
    });

    return drafts.map((draft) => ({
      ...draft,
      explanation: stripHtmlToText(draft.explanation),
    }));
  }

  async refreshCounts(batchId: string) {
    const [completedCount, approvedCount, rejectedCount, publishedCount] =
      await Promise.all([
        this.prisma.questionDraft.count({ where: { batchId } }),
        this.prisma.questionDraft.count({
          where: { batchId, status: "APPROVED" },
        }),
        this.prisma.questionDraft.count({
          where: { batchId, status: "REJECTED" },
        }),
        this.prisma.questionDraft.count({
          where: { batchId, status: "PUBLISHED" },
        }),
      ]);

    return this.prisma.generationBatch.update({
      where: { id: batchId },
      data: {
        completedCount,
        approvedCount,
        rejectedCount,
        publishedCount,
      },
    });
  }
}
