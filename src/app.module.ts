import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { PrismaModule } from "./prisma.module";
import { HealthModule } from "./health/health.module";
import { InternalAuthModule } from "./internal-auth/internal-auth.module";
import { InternalApiKeyGuard } from "./internal-auth/internal-api-key.guard";
import { BatchesModule } from "./batches/batches.module";
import { JobsModule } from "./jobs/jobs.module";
import { DraftsModule } from "./drafts/drafts.module";
import { AssetsModule } from "./assets/assets.module";
import { ProvidersModule } from "./providers/providers.module";
import { CloudinaryModule } from "./cloudinary/cloudinary.module";
import { QcModule } from "./qc/qc.module";
import { PublishModule } from "./publish/publish.module";
import { UsageModule } from "./usage/usage.module";
import { QueuesModule } from "./queues/queues.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ".env",
      isGlobal: true,
    }),
    PrismaModule,
    HealthModule,
    InternalAuthModule,
    ProvidersModule,
    CloudinaryModule,
    QcModule,
    UsageModule,
    QueuesModule,
    BatchesModule,
    JobsModule,
    DraftsModule,
    AssetsModule,
    PublishModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: InternalApiKeyGuard,
    },
  ],
})
export class AppModule {}
