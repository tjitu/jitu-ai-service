import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { stripHtmlToText } from "../common/text";
import { PrismaService } from "../prisma.service";

@Injectable()
export class PublishService {
  constructor(private readonly prisma: PrismaService) {}

  async publishBatch(batchId: string) {
    const batch = await this.prisma.generationBatch.findUnique({
      where: { id: batchId },
    });

    if (!batch) throw new NotFoundException("Generation batch not found");

    if (batch.status === "PUBLISHED") {
      return {
        batchId,
        alreadyPublished: true,
        publishedCount: batch.publishedCount,
        approvedDrafts: [],
      };
    }

    const approvedDrafts = await this.prisma.questionDraft.findMany({
      where: { batchId, status: "APPROVED" },
      orderBy: { order: "asc" },
      include: { assets: true },
    });

    if (approvedDrafts.length === 0) {
      throw new BadRequestException("No approved drafts available to publish");
    }

    await this.prisma.questionDraft.updateMany({
      where: { batchId, status: "APPROVED" },
      data: { status: "PUBLISHED" },
    });

    const publishedDrafts = approvedDrafts.map((draft) => ({
      ...draft,
      explanation: stripHtmlToText(draft.explanation),
    }));

    const updatedBatch = await this.prisma.generationBatch.update({
      where: { id: batchId },
      data: {
        status: "PUBLISHED",
        approvedCount: 0,
        publishedCount: approvedDrafts.length,
        completedAt: new Date(),
      },
    });

    return {
      batchId,
      alreadyPublished: false,
      publishedCount: approvedDrafts.length,
      batch: updatedBatch,
      approvedDrafts: publishedDrafts,
    };
  }
}
