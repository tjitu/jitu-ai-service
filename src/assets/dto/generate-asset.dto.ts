import { IsOptional, IsString } from "class-validator";

export class GenerateAssetDto {
  @IsString()
  @IsOptional()
  prompt?: string;
}
