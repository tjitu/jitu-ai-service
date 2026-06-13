jest.mock("../../generated/prisma/client", () => ({
  BatchStatus: {},
  Prisma: {},
}));
jest.mock("../prisma.service", () => ({ PrismaService: class {} }));

import { BadRequestException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { Difficulty } from "../../generated/prisma/client";
import { BatchesService } from "./batches.service";

const createBatchInput = {
  title: "Paket UTBK",
  tryoutId: "tryout-1",
  tryoutTitle: "Simulasi UTBK",
  subtestId: "subtest-pu",
  subtestName: "FULL_UTBK",
  subject: "Paket UTBK SNBT",
  topic: "TPS dan Tes Literasi",
  difficulty: "MEDIUM" as Difficulty,
  totalQuestions: 160,
  questionTypes: ["PILIHAN_GANDA", "ISIAN_SINGKAT"],
  includeImages: true,
  includeVideos: false,
  packageMode: "UTBK_FULL_PACKAGE",
  subtestPlans: [
    {
      subtestId: "subtest-pu",
      subtestName: "PU",
      subject: "Penalaran Umum",
      topic: "Penalaran Induktif",
      totalQuestions: 30,
      durationMinutes: 30,
    },
    {
      subtestId: "subtest-ppu",
      subtestName: "PPU",
      subject: "Pengetahuan dan Pemahaman Umum",
      topic: "Pemahaman logika",
      totalQuestions: 20,
      durationMinutes: 15,
    },
  ],
};

describe("BatchesService", () => {
  const createMocks = (provider = "demo") => {
    const prisma = {
      generationBatch: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      generationJob: {
        create: jest.fn(),
      },
      questionDraft: {
        deleteMany: jest.fn(),
        count: jest.fn(),
      },
      providerUsage: {
        deleteMany: jest.fn(),
      },
      promptLog: {
        deleteMany: jest.fn(),
      },
    };
    const config = {
      get: jest.fn((key: string) => {
        if (key === "AI_PROVIDER") return provider;
        if (key === "DEMO_ASSET_MODE") return "placeholder";
        return undefined;
      }),
    } as unknown as ConfigService;
    const queue = { addGenerationJob: jest.fn() };
    const pipeline = { generateBatch: jest.fn() };

    return { prisma, config, queue, pipeline };
  };

  it("creates a package batch with total questions from subtest plans", async () => {
    const { prisma, config, queue, pipeline } = createMocks("demo");
    const service = new BatchesService(
      prisma as any,
      config,
      queue as any,
      pipeline as any,
    );
    prisma.generationBatch.create.mockResolvedValue({ id: "batch-1" });

    await service.createBatch(createBatchInput);

    expect(prisma.generationBatch.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        title: "Paket UTBK",
        totalQuestions: 50,
        requestedCount: 50,
        provider: "demo",
        includeImages: true,
        includeVideos: false,
        metadata: expect.objectContaining({
          demo: true,
          demoAssetMode: "placeholder",
          packageMode: "UTBK_FULL_PACKAGE",
          subtestPlans: createBatchInput.subtestPlans,
        }),
      }),
    });
  });

  it("runs demo generation synchronously when starting a draft batch", async () => {
    const { prisma, config, queue, pipeline } = createMocks("demo");
    const service = new BatchesService(
      prisma as any,
      config,
      queue as any,
      pipeline as any,
    );
    const batch = { id: "batch-1", status: "DRAFT" };
    const completedBatch = { ...batch, status: "COMPLETED" };

    prisma.generationBatch.findUnique
      .mockResolvedValueOnce(batch)
      .mockResolvedValueOnce(completedBatch);
    prisma.generationJob.create.mockResolvedValue({ id: "job-1" });

    const result = await service.start("batch-1");

    expect(prisma.questionDraft.deleteMany).toHaveBeenCalledWith({
      where: { batchId: "batch-1" },
    });
    expect(prisma.providerUsage.deleteMany).toHaveBeenCalledWith({
      where: { batchId: "batch-1" },
    });
    expect(prisma.promptLog.deleteMany).toHaveBeenCalledWith({
      where: { batchId: "batch-1" },
    });
    expect(prisma.generationBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: expect.objectContaining({
        status: "RUNNING",
        completedCount: 0,
        failedCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        publishedCount: 0,
      }),
    });
    expect(pipeline.generateBatch).toHaveBeenCalledWith("batch-1", "job-1");
    expect(queue.addGenerationJob).not.toHaveBeenCalled();
    expect(result).toEqual(completedBatch);
  });

  it("queues external generation for worker processing", async () => {
    const { prisma, config, queue, pipeline } = createMocks("openai");
    const service = new BatchesService(
      prisma as any,
      config,
      queue as any,
      pipeline as any,
    );
    const batch = { id: "batch-1", status: "DRAFT" };
    const queuedBatch = { ...batch, status: "QUEUED" };

    prisma.generationBatch.findUnique
      .mockResolvedValueOnce(batch)
      .mockResolvedValueOnce(queuedBatch);
    prisma.generationJob.create.mockResolvedValue({ id: "job-1" });

    const result = await service.start("batch-1");

    expect(prisma.generationBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: { status: "QUEUED" },
    });
    expect(queue.addGenerationJob).toHaveBeenCalledWith({
      batchId: "batch-1",
      jobId: "job-1",
    });
    expect(pipeline.generateBatch).not.toHaveBeenCalled();
    expect(result).toEqual(queuedBatch);
  });

  it("rejects restart from terminal or active statuses", async () => {
    const { prisma, config, queue, pipeline } = createMocks("demo");
    const service = new BatchesService(
      prisma as any,
      config,
      queue as any,
      pipeline as any,
    );
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      status: "COMPLETED",
    });

    await expect(service.start("batch-1")).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.generationJob.create).not.toHaveBeenCalled();
  });

  it("cancels an existing batch", async () => {
    const { prisma, config, queue, pipeline } = createMocks("demo");
    const service = new BatchesService(
      prisma as any,
      config,
      queue as any,
      pipeline as any,
    );
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      status: "RUNNING",
    });
    prisma.generationBatch.update.mockResolvedValue({
      id: "batch-1",
      status: "CANCELLED",
    });

    const result = await service.cancel("batch-1");

    expect(prisma.generationBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: {
        status: "CANCELLED",
        cancelledAt: expect.any(Date),
      },
    });
    expect(result.status).toBe("CANCELLED");
  });
});
