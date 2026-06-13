import { Body, Controller, Param, Post } from "@nestjs/common";
import { ApiSecurity, ApiTags } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { GenerateAssetDto } from "./dto/generate-asset.dto";

@ApiTags("assets")
@ApiSecurity("internal-api-key")
@Controller("drafts/:id/assets")
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) {}

  @Post("image")
  generateImage(@Param("id") id: string, @Body() dto: GenerateAssetDto) {
    return this.assetsService.generateImage(id, dto);
  }

  @Post("video")
  generateVideo(@Param("id") id: string, @Body() dto: GenerateAssetDto) {
    return this.assetsService.generateVideo(id, dto);
  }
}
