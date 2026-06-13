import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigService } from "@nestjs/config";
import { AiQueueService } from "./queues.service";

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const redisUrl = new URL(
          configService.get("REDIS_URL") || "redis://localhost:6379",
        );

        return {
          connection: {
            host: redisUrl.hostname,
            port: Number(redisUrl.port || 6379),
            username: redisUrl.username || undefined,
            password: redisUrl.password || undefined,
            db: redisUrl.pathname
              ? Number(redisUrl.pathname.replace("/", "") || 0)
              : 0,
          },
        };
      },
    }),
    BullModule.registerQueue(
      { name: "ai-generation" },
      { name: "asset-upload" },
      { name: "publish" },
    ),
  ],
  providers: [AiQueueService],
  exports: [BullModule, AiQueueService],
})
export class QueuesModule {}
