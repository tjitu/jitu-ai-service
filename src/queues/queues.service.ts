import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";

@Injectable()
export class AiQueueService {
  constructor(
    @InjectQueue("ai-generation")
    private readonly generationQueue: Queue<{ batchId: string; jobId: string }>,
  ) {}

  async addGenerationJob(data: { batchId: string; jobId: string }) {
    return this.generationQueue.add("generate-batch", data, {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
      removeOnComplete: 100,
      removeOnFail: 200,
    });
  }
}
