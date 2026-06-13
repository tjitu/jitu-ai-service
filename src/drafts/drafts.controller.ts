import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { RegenerateDraftDto } from "./dto/regenerate-draft.dto";
import { RejectDraftDto } from "./dto/reject-draft.dto";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { DraftsService } from "./drafts.service";

@ApiTags("drafts")
@ApiSecurity("internal-api-key")
@Controller("drafts")
export class DraftsController {
  constructor(private readonly draftsService: DraftsService) {}

  @Get(":id")
  findOne(@Param("id") id: string) {
    return this.draftsService.findOne(id);
  }

  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateDraftDto) {
    return this.draftsService.update(id, dto);
  }

  @Post(":id/approve")
  approve(@Param("id") id: string) {
    return this.draftsService.approve(id);
  }

  @Post(":id/reject")
  reject(@Param("id") id: string, @Body() dto: RejectDraftDto) {
    return this.draftsService.reject(id, dto);
  }

  @Post(":id/regenerate")
  regenerate(@Param("id") id: string, @Body() dto: RegenerateDraftDto) {
    return this.draftsService.regenerate(id, dto);
  }
}
