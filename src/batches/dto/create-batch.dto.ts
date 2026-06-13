import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { Difficulty, VideoStrategy } from "../../../generated/prisma/client";

export class SubtestPlanDto {
  @IsString()
  subtestId: string;

  @IsString()
  subtestName: string;

  @IsString()
  subject: string;

  @IsString()
  topic: string;

  @IsInt()
  @Min(1)
  @Max(100)
  totalQuestions: number;

  @IsInt()
  @Min(1)
  durationMinutes: number;
}

export class CreateBatchDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  tryoutId: string;

  @IsString()
  @IsOptional()
  tryoutTitle?: string;

  @IsString()
  subtestId: string;

  @IsString()
  subtestName: string;

  @IsString()
  subject: string;

  @IsString()
  topic: string;

  @IsEnum(Difficulty)
  difficulty: Difficulty;

  @IsInt()
  @Min(1)
  @Max(200)
  totalQuestions: number;

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  questionTypes: string[];

  @IsBoolean()
  @IsOptional()
  includeImages?: boolean;

  @IsBoolean()
  @IsOptional()
  includeVideos?: boolean;

  @IsEnum(VideoStrategy)
  @IsOptional()
  videoStrategy?: VideoStrategy;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => SubtestPlanDto)
  @IsOptional()
  subtestPlans?: SubtestPlanDto[];

  @IsString()
  @IsOptional()
  packageMode?: string;
}
