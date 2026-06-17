import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { stripHtmlToText } from "../common/text";
import { PrismaService } from "../prisma.service";
import type { QuestionProvider } from "../providers/interfaces";
import { QUESTION_PROVIDER } from "../providers/provider.tokens";
import { UsageService } from "../usage/usage.service";
import { RegenerateDraftDto } from "./dto/regenerate-draft.dto";
import { RejectDraftDto } from "./dto/reject-draft.dto";
import { UpdateDraftDto } from "./dto/update-draft.dto";

@Injectable()
export class DraftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usageService: UsageService,
    @Inject(QUESTION_PROVIDER)
    private readonly questionProvider: QuestionProvider,
  ) {}

  async findOne(id: string) {
    const draft = await this.prisma.questionDraft.findUnique({
      where: { id },
      include: { assets: true, usages: true, promptLogs: true },
    });

    if (!draft) throw new NotFoundException("Question draft not found");
    return {
      ...draft,
      explanation: stripHtmlToText(draft.explanation),
    };
  }

  async update(id: string, dto: UpdateDraftDto) {
    await this.findOne(id);

    return this.prisma.questionDraft.update({
      where: { id },
      data: {
        content: dto.content,
        explanation:
          dto.explanation === undefined
            ? undefined
            : stripHtmlToText(dto.explanation),
        correctAnswer: dto.correctAnswer,
        options: dto.options as unknown as Prisma.InputJsonValue | undefined,
        points: dto.points,
        qcNotes: dto.qcNotes,
        revision: { increment: 1 },
      },
      include: { assets: true },
    });
  }

  async approve(id: string) {
    const draft = await this.findOne(id);

    const updated = await this.prisma.questionDraft.update({
      where: { id },
      data: { status: "APPROVED", qcNotes: draft.qcNotes },
      include: { assets: true },
    });

    await this.refreshBatchCounts(draft.batchId);
    return updated;
  }

  async reject(id: string, dto: RejectDraftDto) {
    const draft = await this.findOne(id);

    const updated = await this.prisma.questionDraft.update({
      where: { id },
      data: {
        status: "REJECTED",
        qcNotes: dto.reason || draft.qcNotes,
      },
      include: { assets: true },
    });

    await this.refreshBatchCounts(draft.batchId);
    return updated;
  }

  async regenerate(id: string, dto: RegenerateDraftDto) {
    const draft = await this.findOne(id);
    const batch = await this.prisma.generationBatch.findUnique({
      where: { id: draft.batchId },
    });

    if (!batch) throw new NotFoundException("Generation batch not found");

    await this.prisma.questionDraft.update({
      where: { id },
      data: { status: "REGENERATING" },
    });

    const [generated] = await this.questionProvider.generateQuestions({
      batchId: batch.id,
      tryoutId: batch.tryoutId,
      subtestId: draft.subtestId || batch.subtestId,
      subtestName: draft.subtestName || batch.subtestName,
      subject: draft.subject,
      topic: dto.instructions
        ? `${draft.topic} (${dto.instructions})`
        : draft.topic,
      difficulty: batch.difficulty,
      totalQuestions: 1,
      questionTypes: [draft.type],
    });

    const updated = await this.prisma.questionDraft.update({
      where: { id },
      data: {
        status: "DRAFT",
        subtestId: generated.subtestId,
        subtestName: generated.subtestName,
        subject: generated.subject,
        topic: generated.topic,
        content: generated.content,
        explanation: stripHtmlToText(generated.explanation),
        correctAnswer: generated.correctAnswer,
        options: generated.options as unknown as Prisma.InputJsonValue,
        imagePrompt: generated.imagePrompt,
        videoPrompt: generated.videoPrompt,
        metadata: generated.rawResponse as Prisma.InputJsonValue,
        revision: { increment: 1 },
      },
      include: { assets: true },
    });

    await this.prisma.promptLog.create({
      data: {
        batchId: batch.id,
        draftId: id,
        provider: generated.usage.provider,
        operation: "question_regeneration",
        prompt: generated.prompt,
        response: generated.rawResponse as Prisma.InputJsonValue,
      },
    });

    await this.usageService.createUsage(
      {
        ...generated.usage,
        operation: "question_regeneration",
      },
      { batchId: batch.id, draftId: id },
    );

    await this.refreshBatchCounts(batch.id);
    return updated;
  }

  private async refreshBatchCounts(batchId: string) {
    const [approvedCount, rejectedCount, publishedCount] = await Promise.all([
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

    await this.prisma.generationBatch.update({
      where: { id: batchId },
      data: { approvedCount, rejectedCount, publishedCount },
    });
  }
}
