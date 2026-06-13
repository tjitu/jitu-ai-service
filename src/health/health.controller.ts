import { Controller, Get } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiTags } from "@nestjs/swagger";
import { PrismaService } from "../prisma.service";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  health() {
    return {
      status: "ok",
      service: "jitu-ai-service",
      timestamp: new Date().toISOString(),
    };
  }

  @Get("ready")
  async ready() {
    let database = "ok";

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = "unavailable";
    }

    const provider = this.configService.get("AI_PROVIDER") || "mock";

    return {
      status: database === "ok" ? "ok" : "degraded",
      service: "jitu-ai-service",
      database,
      provider,
      isMock: provider === "mock",
      mockAssetMode: this.configService.get("MOCK_ASSET_MODE") || null,
      timestamp: new Date().toISOString(),
    };
  }
}
