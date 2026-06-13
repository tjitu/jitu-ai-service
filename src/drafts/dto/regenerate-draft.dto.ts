import { IsOptional, IsString } from "class-validator";

export class RegenerateDraftDto {
  @IsString()
  @IsOptional()
  instructions?: string;
}
