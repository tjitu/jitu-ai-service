import { Controller, Get, Param } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { JobsService } from "./jobs.service";

@ApiTags("jobs")
@ApiSecurity("internal-api-key")
@Controller("jobs")
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.jobsService.findOne(id);
  }
}
