import { IsOptional, IsString } from "class-validator";

export class RejectDraftDto {
  @IsString()
  @IsOptional()
  reason?: string;
}
