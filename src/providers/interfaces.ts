import type { Difficulty, VideoStrategy } from "../../generated/prisma/client";

export interface QuestionGenerationInput {
  batchId: string;
  tryoutId: string;
  subtestId: string;
  subtestName: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  totalQuestions: number;
  questionTypes: string[];
}

export interface GeneratedQuestionDraft {
  order: number;
  subtestId: string;
  subtestName: string;
  type: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  content: string;
  explanation: string;
  correctAnswer?: string;
  options: GeneratedQuestionOption[];
  points: number;
  imagePrompt?: string;
  videoPrompt?: string;
  prompt: string;
  rawResponse: Record<string, unknown>;
  usage: ProviderUsageDraft;
}

export interface GeneratedQuestionOption {
  label: string;
  content: string;
  isCorrect: boolean;
  order: number;
}

export interface ProviderUsageDraft {
  provider: string;
  model: string;
  operation: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number;
  metadata?: Record<string, unknown>;
}

export interface QuestionProvider {
  generateQuestions(
    input: QuestionGenerationInput,
  ): Promise<GeneratedQuestionDraft[]>;
}

export interface QuestionReviewInput {
  batchId: string;
  draftId: string;
  order: number;
  subtestName?: string | null;
  type: string;
  subject: string;
  topic: string;
  difficulty: Difficulty;
  content: string;
  explanation: string;
  correctAnswer?: string | null;
  options: GeneratedQuestionOption[];
}

export interface QuestionReviewResult {
  approved: boolean;
  score: number;
  qcNotes: string;
  prompt: string;
  rawResponse: Record<string, unknown>;
  usage: ProviderUsageDraft;
}

export interface QuestionReviewProvider {
  reviewQuestion(input: QuestionReviewInput): Promise<QuestionReviewResult>;
}

export interface AssetGenerationInput {
  batchId: string;
  draftId: string;
  subject: string;
  topic: string;
  prompt?: string;
  content: string;
}

export interface GeneratedAsset {
  provider: string;
  sourceUrl?: string;
  secureUrl?: string;
  publicId?: string;
  resourceType: "image" | "video";
  format?: string;
  bytes?: number;
  duration?: number;
  width?: number;
  height?: number;
  metadata?: Record<string, unknown>;
  usage: ProviderUsageDraft;
}

export interface ImageProvider {
  generateQuestionImage(input: AssetGenerationInput): Promise<GeneratedAsset>;
}

export interface VideoGenerationInput extends AssetGenerationInput {
  strategy?: VideoStrategy | null;
}

export interface VideoProvider {
  generateSolutionVideo(input: VideoGenerationInput): Promise<GeneratedAsset>;
}
