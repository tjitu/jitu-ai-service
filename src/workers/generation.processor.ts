import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { GenerationPipelineService } from "../batches/generation-pipeline.service";

@Processor("ai-generation")
export class GenerationProcessor extends WorkerHost {
  constructor(private readonly pipelineService: GenerationPipelineService) {
    super();
  }

  async process(job: Job<{ batchId: string; jobId: string }>) {
    if (job.name !== "generate-batch") return;
    await this.pipelineService.generateBatch(job.data.batchId, job.data.jobId);
  }
}
