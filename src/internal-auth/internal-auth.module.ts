import { Module } from "@nestjs/common";
import { InternalApiKeyGuard } from "./internal-api-key.guard";

@Module({
  providers: [InternalApiKeyGuard],
  exports: [InternalApiKeyGuard],
})
export class InternalAuthModule {}
