import { Module } from "@nestjs/common";
import { ProvidersModule } from "../providers/providers.module";
import { UsageModule } from "../usage/usage.module";
import { AssetsController } from "./assets.controller";
import { AssetsService } from "./assets.service";

@Module({
  imports: [ProvidersModule, UsageModule],
  controllers: [AssetsController],
  providers: [AssetsService],
})
export class AssetsModule {}
