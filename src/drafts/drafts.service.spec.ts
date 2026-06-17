jest.mock("../../generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("../prisma.service", () => ({ PrismaService: class {} }));

import { NotFoundException } from "@nestjs/common";
import type { Difficulty } from "../../generated/prisma/client";
import { DraftsService } from "./drafts.service";

describe("DraftsService", () => {
  const createMocks = () => {
    const prisma = {
      questionDraft: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      generationBatch: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      promptLog: {
        create: jest.fn(),
      },
    };
    prisma.questionDraft.count = jest.fn();
    const usageService = { createUsage: jest.fn() };
    const questionProvider = { generateQuestions: jest.fn() };

    return { prisma, usageService, questionProvider };
  };

  const draft = {
    id: "draft-1",
    batchId: "batch-1",
    order: 7,
    status: "APPROVED",
    subtestId: "subtest-pu",
    subtestName: "PU",
    type: "PILIHAN_GANDA",
    subject: "Penalaran Umum",
    topic: "Pola bilangan",
    difficulty: "MEDIUM" as Difficulty,
    content: "<p>Soal lama</p>",
    explanation: "<p>Pembahasan lama</p>",
    correctAnswer: "A",
    options: [
      { label: "A", content: "Benar", isCorrect: true, order: 1 },
      { label: "B", content: "Salah", isCorrect: false, order: 2 },
    ],
    qcNotes: "AI review demo",
  };

  it("throws when a draft is missing", async () => {
    const { prisma, usageService, questionProvider } = createMocks();
    const service = new DraftsService(
      prisma as any,
      usageService as any,
      questionProvider as any,
    );
    prisma.questionDraft.findUnique.mockResolvedValue(null);

    await expect(service.findOne("missing")).rejects.toThrow(NotFoundException);
  });

  it("updates editable draft fields and increments revision", async () => {
    const { prisma, usageService, questionProvider } = createMocks();
    const service = new DraftsService(
      prisma as any,
      usageService as any,
      questionProvider as any,
    );
    prisma.questionDraft.findUnique.mockResolvedValue(draft);
    prisma.questionDraft.update.mockResolvedValue({
      ...draft,
      content: "<p>Soal baru</p>",
    });

    await service.update("draft-1", {
      content: "<p>Soal baru</p>",
      explanation: "<p>Manual <strong>baru</strong></p>",
      qcNotes: "manual edit",
      points: 3,
    });

    expect(prisma.questionDraft.update).toHaveBeenCalledWith({
      where: { id: "draft-1" },
      data: expect.objectContaining({
        content: "<p>Soal baru</p>",
        explanation: "Manual baru",
        qcNotes: "manual edit",
        points: 3,
        revision: { increment: 1 },
      }),
      include: { assets: true },
    });
  });

  it("rejects a draft and refreshes batch counts", async () => {
    const { prisma, usageService, questionProvider } = createMocks();
    const service = new DraftsService(
      prisma as any,
      usageService as any,
      questionProvider as any,
    );
    prisma.questionDraft.findUnique.mockResolvedValue(draft);
    prisma.questionDraft.update.mockResolvedValue({
      ...draft,
      status: "REJECTED",
    });
    prisma.questionDraft.count
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);

    const result = await service.reject("draft-1", {
      reason: "opsi kurang jelas",
    });

    expect(prisma.questionDraft.update).toHaveBeenCalledWith({
      where: { id: "draft-1" },
      data: {
        status: "REJECTED",
        qcNotes: "opsi kurang jelas",
      },
      include: { assets: true },
    });
    expect(prisma.generationBatch.update).toHaveBeenCalledWith({
      where: { id: "batch-1" },
      data: {
        approvedCount: 12,
        rejectedCount: 1,
        publishedCount: 0,
      },
    });
    expect(result.status).toBe("REJECTED");
  });

  it("regenerates a draft, records prompt and usage, then refreshes counts", async () => {
    const { prisma, usageService, questionProvider } = createMocks();
    const service = new DraftsService(
      prisma as any,
      usageService as any,
      questionProvider as any,
    );
    const batch = {
      id: "batch-1",
      tryoutId: "tryout-1",
      subtestId: "subtest-pu",
      subtestName: "PU",
      difficulty: "MEDIUM",
    };
    const generated = {
      order: 1,
      subtestId: "subtest-pu",
      subtestName: "PU",
      type: "PILIHAN_GANDA",
      subject: "Penalaran Umum",
      topic: "Pola bilangan (buat lebih sulit)",
      difficulty: "MEDIUM",
      content: "<p>Soal baru</p>",
      explanation: "<p>Pembahasan baru</p>",
      correctAnswer: "B",
      options: [
        { label: "A", content: "Salah", isCorrect: false, order: 1 },
        { label: "B", content: "Benar", isCorrect: true, order: 2 },
      ],
      imagePrompt: "diagram pola",
      videoPrompt: "solusi pola",
      rawResponse: { ok: true },
      prompt: "prompt regen",
      usage: {
        provider: "demo",
        model: "demo",
        operation: "question_generation",
        promptTokens: 10,
        completionTokens: 20,
        totalTokens: 30,
        costUsd: 0.001,
      },
    };

    prisma.questionDraft.findUnique.mockResolvedValue(draft);
    prisma.generationBatch.findUnique.mockResolvedValue(batch);
    prisma.questionDraft.update
      .mockResolvedValueOnce({ ...draft, status: "REGENERATING" })
      .mockResolvedValueOnce({ ...draft, ...generated, status: "DRAFT" });
    questionProvider.generateQuestions.mockResolvedValue([generated]);
    prisma.questionDraft.count
      .mockResolvedValueOnce(11)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(0);

    const result = await service.regenerate("draft-1", {
      instructions: "buat lebih sulit",
    });

    expect(questionProvider.generateQuestions).toHaveBeenCalledWith(
      expect.objectContaining({
        batchId: "batch-1",
        totalQuestions: 1,
        questionTypes: ["PILIHAN_GANDA"],
        topic: "Pola bilangan (buat lebih sulit)",
      }),
    );
    expect(prisma.questionDraft.update).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          explanation: "Pembahasan baru",
        }),
      }),
    );
    expect(prisma.promptLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        operation: "question_regeneration",
        prompt: "prompt regen",
      }),
    });
    expect(usageService.createUsage).toHaveBeenCalledWith(
      expect.objectContaining({ operation: "question_regeneration" }),
      { batchId: "batch-1", draftId: "draft-1" },
    );
    expect(result.status).toBe("DRAFT");
  });
});
