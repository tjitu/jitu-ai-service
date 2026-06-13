import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

export class DraftOptionDto {
  @IsString()
  label: string;

  @IsString()
  content: string;

  @IsOptional()
  isCorrect?: boolean;

  @IsInt()
  order: number;
}

export class UpdateDraftDto {
  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  explanation?: string;

  @IsString()
  @IsOptional()
  correctAnswer?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DraftOptionDto)
  @IsOptional()
  options?: DraftOptionDto[];

  @IsInt()
  @IsOptional()
  points?: number;

  @IsString()
  @IsOptional()
  qcNotes?: string;
}
