import { Module } from "@nestjs/common";
import { QueuesModule } from "../queues/queues.module";
import { BatchesModule } from "../batches/batches.module";
import { GenerationProcessor } from "./generation.processor";

@Module({
  imports: [QueuesModule, BatchesModule],
  providers: [GenerationProcessor],
})
export class WorkersModule {}
