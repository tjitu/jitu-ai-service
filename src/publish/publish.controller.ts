import { Controller, Param, Post } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { PublishService } from "./publish.service";

@ApiTags("publish")
@ApiSecurity("internal-api-key")
@Controller("publish")
export class PublishController {
  constructor(private readonly publishService: PublishService) {}

  @Post("batches/:batchId")
  publishBatch(@Param("batchId") batchId: string) {
    return this.publishService.publishBatch(batchId);
  }
}
