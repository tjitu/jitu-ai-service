import { Controller, Get, Param } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { UsageService } from "./usage.service";

@ApiTags("usage")
@ApiSecurity("internal-api-key")
@Controller("usage")
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get("batches/:batchId")
  getBatchUsage(@Param("batchId") batchId: string) {
    return this.usageService.getBatchUsage(batchId);
  }
}
