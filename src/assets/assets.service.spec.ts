jest.mock("../../generated/prisma/client", () => ({ Prisma: {} }));
jest.mock("../prisma.service", () => ({ PrismaService: class {} }));

import { NotFoundException } from "@nestjs/common";
import { AssetsService } from "./assets.service";

describe("AssetsService", () => {
  const createMocks = () => {
    const prisma = {
      questionDraft: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      generationBatch: {
        findUnique: jest.fn(),
      },
      asset: {
        create: jest.fn(),
      },
    };
    const usageService = { createUsage: jest.fn() };
    const imageProvider = { generateQuestionImage: jest.fn() };
    const videoProvider = { generateSolutionVideo: jest.fn() };

    return { prisma, usageService, imageProvider, videoProvider };
  };

  const draft = {
    id: "draft-1",
    batchId: "batch-1",
    subject: "Penalaran Umum",
    topic: "Pola bilangan",
    content: "<p>Soal</p>",
    imagePrompt: "gambar pola",
    videoPrompt: "video pola",
  };

  const asset = {
    provider: "demo",
    sourceUrl: "https://example.test/asset.png",
    secureUrl: "https://example.test/asset.png",
    publicId: "demo/draft-1",
    resourceType: "image" as const,
    format: "png",
    bytes: 1200,
    width: 1200,
    height: 675,
    metadata: { demo: true },
    usage: {
      provider: "demo",
      model: "demo-image-placeholder-v1",
      operation: "image_generation",
      promptTokens: 10,
      completionTokens: 0,
      totalTokens: 10,
      costUsd: 0.001,
    },
  };

  it("throws when generating an asset for a missing draft", async () => {
    const { prisma, usageService, imageProvider, videoProvider } = createMocks();
    const service = new AssetsService(
      prisma as any,
      usageService as any,
      imageProvider as any,
      videoProvider as any,
    );
    prisma.questionDraft.findUnique.mockResolvedValue(null);

    await expect(service.generateImage("missing", {})).rejects.toThrow(
      NotFoundException,
    );
  });

  it("generates an image, saves it, links it to the draft, and records usage", async () => {
    const { prisma, usageService, imageProvider, videoProvider } = createMocks();
    const service = new AssetsService(
      prisma as any,
      usageService as any,
      imageProvider as any,
      videoProvider as any,
    );
    prisma.questionDraft.findUnique
      .mockResolvedValueOnce(draft)
      .mockResolvedValueOnce({ ...draft, assets: [{ id: "asset-1" }] });
    imageProvider.generateQuestionImage.mockResolvedValue(asset);
    prisma.asset.create.mockResolvedValue({ id: "asset-1" });

    const result = await service.generateImage("draft-1", {
      prompt: "custom prompt",
    });

    expect(imageProvider.generateQuestionImage).toHaveBeenCalledWith({
      batchId: "batch-1",
      draftId: "draft-1",
      subject: "Penalaran Umum",
      topic: "Pola bilangan",
      prompt: "custom prompt",
      content: "<p>Soal</p>",
    });
    expect(prisma.questionDraft.update).toHaveBeenCalledWith({
      where: { id: "draft-1" },
      data: { imageAssetId: "asset-1" },
    });
    expect(usageService.createUsage).toHaveBeenCalledWith(asset.usage, {
      batchId: "batch-1",
      draftId: "draft-1",
    });
    expect(result?.assets).toHaveLength(1);
  });

  it("generates a video using the batch video strategy", async () => {
    const { prisma, usageService, imageProvider, videoProvider } = createMocks();
    const service = new AssetsService(
      prisma as any,
      usageService as any,
      imageProvider as any,
      videoProvider as any,
    );
    const videoAsset = {
      ...asset,
      resourceType: "video" as const,
      format: "mp4",
      duration: 24,
      usage: { ...asset.usage, operation: "video_generation" },
    };
    prisma.questionDraft.findUnique
      .mockResolvedValueOnce(draft)
      .mockResolvedValueOnce({ ...draft, assets: [{ id: "asset-video-1" }] });
    prisma.generationBatch.findUnique.mockResolvedValue({
      id: "batch-1",
      videoStrategy: "AI_VIDEO",
    });
    videoProvider.generateSolutionVideo.mockResolvedValue(videoAsset);
    prisma.asset.create.mockResolvedValue({ id: "asset-video-1" });

    await service.generateVideo("draft-1", {});

    expect(videoProvider.generateSolutionVideo).toHaveBeenCalledWith(
      expect.objectContaining({
        batchId: "batch-1",
        draftId: "draft-1",
        prompt: "video pola",
        strategy: "AI_VIDEO",
      }),
    );
    expect(prisma.questionDraft.update).toHaveBeenCalledWith({
      where: { id: "draft-1" },
      data: { videoAssetId: "asset-video-1" },
    });
  });
});
