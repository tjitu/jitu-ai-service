import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma.service";

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(id: string) {
    const job = await this.prisma.generationJob.findUnique({
      where: { id },
      include: {
        batch: true,
        drafts: true,
        usages: true,
      },
    });

    if (!job) throw new NotFoundException("Generation job not found");
    return job;
  }
}
