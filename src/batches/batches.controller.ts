import { Body, Controller, Get, Param, Post, Query } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { BatchesService } from "./batches.service";

@ApiTags("batches")
@ApiSecurity("internal-api-key")
@Controller("batches")
export class BatchesController {
  constructor(private readonly batchesService: BatchesService) {}

  @Post()
  createBatch(@Body() dto: CreateBatchDto) {
    return this.batchesService.createBatch(dto);
  }

  @Get()
  findAll(@Query("status") status?: string) {
    return this.batchesService.findAll(status);
  }

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.batchesService.findOne(id);
  }

  @Post(":id/start")
  start(@Param("id") id: string) {
    return this.batchesService.start(id);
  }

  @Post(":id/cancel")
  cancel(@Param("id") id: string) {
    return this.batchesService.cancel(id);
  }

  @Get(":id/drafts")
  getDrafts(@Param("id") id: string) {
    return this.batchesService.getDrafts(id);
  }
}
