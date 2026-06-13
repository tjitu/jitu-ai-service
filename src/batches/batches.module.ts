import { Module } from "@nestjs/common";
import { ProvidersModule } from "../providers/providers.module";
import { UsageModule } from "../usage/usage.module";
import { QueuesModule } from "../queues/queues.module";
import { BatchesController } from "./batches.controller";
import { BatchesService } from "./batches.service";
import { GenerationPipelineService } from "./generation-pipeline.service";

@Module({
  imports: [ProvidersModule, UsageModule, QueuesModule],
  controllers: [BatchesController],
  providers: [BatchesService, GenerationPipelineService],
  exports: [BatchesService, GenerationPipelineService],
})
export class BatchesModule {}
