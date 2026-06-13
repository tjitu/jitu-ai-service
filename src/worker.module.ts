import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma.module";
import { ProvidersModule } from "./providers/providers.module";
import { UsageModule } from "./usage/usage.module";
import { QueuesModule } from "./queues/queues.module";
import { BatchesModule } from "./batches/batches.module";
import { WorkersModule } from "./workers/workers.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ".env",
      isGlobal: true,
    }),
    PrismaModule,
    ProvidersModule,
    UsageModule,
    QueuesModule,
    BatchesModule,
    WorkersModule,
  ],
})
export class WorkerAppModule {}
