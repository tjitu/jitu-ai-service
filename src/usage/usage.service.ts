import { Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../prisma.service";
import { ProviderUsageDraft } from "../providers/interfaces";

@Injectable()
export class UsageService {
  constructor(private readonly prisma: PrismaService) {}

  async createUsage(
    usage: ProviderUsageDraft,
    ids: { batchId: string; draftId?: string; jobId?: string },
  ) {
    return this.prisma.providerUsage.create({
      data: {
        batchId: ids.batchId,
        draftId: ids.draftId,
        jobId: ids.jobId,
        provider: usage.provider,
        model: usage.model,
        operation: usage.operation,
        promptTokens: usage.promptTokens,
        completionTokens: usage.completionTokens,
        totalTokens: usage.totalTokens,
        costUsd: usage.costUsd,
        metadata: usage.metadata as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async getBatchUsage(batchId: string) {
    const usages = await this.prisma.providerUsage.findMany({
      where: { batchId },
      orderBy: { createdAt: "desc" },
    });

    const totals = usages.reduce(
      (acc, usage) => {
        acc.promptTokens += usage.promptTokens;
        acc.completionTokens += usage.completionTokens;
        acc.totalTokens += usage.totalTokens;
        acc.costUsd += Number(usage.costUsd);
        return acc;
      },
      {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        costUsd: 0,
      },
    );

    return {
      batchId,
      totals: {
        ...totals,
        costUsd: Number(totals.costUsd.toFixed(6)),
      },
      usages,
    };
  }
}
