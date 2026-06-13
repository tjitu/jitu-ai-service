import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../prisma.service";
import type {
  GeneratedAsset,
  ImageProvider,
  VideoProvider,
} from "../providers/interfaces";
import { IMAGE_PROVIDER, VIDEO_PROVIDER } from "../providers/provider.tokens";
import { UsageService } from "../usage/usage.service";
import { GenerateAssetDto } from "./dto/generate-asset.dto";

@Injectable()
export class AssetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usageService: UsageService,
    @Inject(IMAGE_PROVIDER)
    private readonly imageProvider: ImageProvider,
    @Inject(VIDEO_PROVIDER)
    private readonly videoProvider: VideoProvider,
  ) {}

  async generateImage(draftId: string, dto: GenerateAssetDto) {
    const draft = await this.getDraft(draftId);
    const asset = await this.imageProvider.generateQuestionImage({
      batchId: draft.batchId,
      draftId,
      subject: draft.subject,
      topic: draft.topic,
      prompt: dto.prompt || draft.imagePrompt || undefined,
      content: draft.content,
    });

    return this.saveAsset(draft.batchId, draftId, "IMAGE", asset);
  }

  async generateVideo(draftId: string, dto: GenerateAssetDto) {
    const draft = await this.getDraft(draftId);
    const batch = await this.prisma.generationBatch.findUnique({
      where: { id: draft.batchId },
    });

    const asset = await this.videoProvider.generateSolutionVideo({
      batchId: draft.batchId,
      draftId,
      subject: draft.subject,
      topic: draft.topic,
      prompt: dto.prompt || draft.videoPrompt || undefined,
      content: draft.content,
      strategy: batch?.videoStrategy,
    });

    return this.saveAsset(draft.batchId, draftId, "VIDEO", asset);
  }

  private async getDraft(draftId: string) {
    const draft = await this.prisma.questionDraft.findUnique({
      where: { id: draftId },
    });

    if (!draft) throw new NotFoundException("Question draft not found");
    return draft;
  }

  private async saveAsset(
    batchId: string,
    draftId: string,
    kind: "IMAGE" | "VIDEO",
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

    await this.usageService.createUsage(asset.usage, { batchId, draftId });

    return this.prisma.questionDraft.findUnique({
      where: { id: draftId },
      include: { assets: true },
    });
  }
}
