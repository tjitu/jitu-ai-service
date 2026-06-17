jest.mock("../prisma.service", () => ({ PrismaService: class {} }));

import { BadRequestException, NotFoundException } from "@nestjs/common";
import { PublishService } from "./publish.service";

describe("PublishService", () => {
  const createMocks = () => {
    const prisma = {
      generationBatch: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      questionDraft: {
        findMany: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    return { prisma };
  };

  it("throws when the batch does not exist", async () => {
    const { prisma } = createMocks();
    const service = new PublishService(prisma as any);
    prisma.generationBatch.findUnique.mockResolvedValue(null);

    await expect(service.publishBatch("missing")).rejects.toThrow(
      NotFoundException,
    );
  });

  it("is idempotent for an already published batch", async () => {
    const { prisma } = createMocks();
    const service = new PublishService(prisma as any);
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      status: "PUBLISHED",
      publishedCount: 160,
    });

    const result = await service.publishBatch("batch-1");

    expect(result).toEqual({
      batchId: "batch-1",
      alreadyPublished: true,
      publishedCount: 160,
      approvedDrafts: [],
    });
    expect(prisma.questionDraft.findMany).not.toHaveBeenCalled();
  });

  it("rejects publish when there are no approved drafts", async () => {
    const { prisma } = createMocks();
    const service = new PublishService(prisma as any);
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      status: "COMPLETED",
    });
    prisma.questionDraft.findMany.mockResolvedValue([]);

    await expect(service.publishBatch("batch-1")).rejects.toThrow(
      BadRequestException,
    );
  });

  it("marks approved drafts and batch as published", async () => {
    const { prisma } = createMocks();
    const service = new PublishService(prisma as any);
    const approvedDrafts = [
      {
        id: "draft-1",
        status: "APPROVED",
        order: 1,
        explanation: "<p>Pembahasan <strong>satu</strong></p>",
        assets: [],
      },
      {
        id: "draft-2",
        status: "APPROVED",
        order: 2,
        explanation: "<p>Pembahasan dua</p>",
        assets: [],
      },
    ];
    const updatedBatch = {
      id: "batch-1",
      status: "PUBLISHED",
      publishedCount: 2,
    };
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      status: "COMPLETED",
    });
    prisma.questionDraft.findMany.mockResolvedValue(approvedDrafts);
    prisma.generationBatch.update.mockResolvedValue(updatedBatch);

    const result = await service.publishBatch("batch-1");

    expect(prisma.questionDraft.updateMany).toHaveBeenCalledWith({
      where: { batchId: "batch-1", status: "APPROVED" },
      data: { status: "PUBLISHED" },
    });
    expect(prisma.generationBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: {
        status: "PUBLISHED",
        approvedCount: 0,
        publishedCount: 2,
        completedAt: expect.any(Date),
      },
    });
    expect(result).toEqual({
      batchId: "batch-1",
      alreadyPublished: false,
      publishedCount: 2,
      batch: updatedBatch,
      approvedDrafts: [
        {
          ...approvedDrafts[0],
          explanation: "Pembahasan satu",
        },
        {
          ...approvedDrafts[1],
          explanation: "Pembahasan dua",
        },
      ],
    });
  });
});
