import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  GeneratedQuestionDraft,
  QuestionGenerationInput,
  QuestionProvider,
} from "./interfaces";
import { OpenAIClient } from "./openai-client";
import { estimateOpenAICostUsd } from "./openai-usage";

interface OpenAIQuestionResponse {
  questions: Array<{
    order: number;
    type: string;
    subject: string;
    topic: string;
    content: string;
    explanation: string;
    correctAnswer: string;
    options: Array<{
      label: string;
      content: string;
      isCorrect: boolean;
      order: number;
    }>;
    imagePrompt: string;
    videoPrompt: string;
  }>;
}

@Injectable()
export class OpenAIQuestionProvider implements QuestionProvider {
  constructor(private readonly configService: ConfigService) {}

  async generateQuestions(
    input: QuestionGenerationInput,
  ): Promise<GeneratedQuestionDraft[]> {
    const model = this.configService.get("OPENAI_TEXT_MODEL") || "gpt-4.1-mini";
    const prompt = this.createPrompt(input);
    const client = new OpenAIClient(
      this.configService.get("OPENAI_API_KEY") || "",
    );

    const response = await client.createResponse<OpenAIQuestionResponse>({
      model,
      input: [
        {
          role: "system",
          content:
            "Anda adalah pembuat soal UTBK/SNBT Indonesia. Buat soal berkualitas tinggi, valid, bervariasi, dan siap review akademik.",
        },
        { role: "user", content: prompt },
      ],
      max_output_tokens: Number(
        this.configService.get("OPENAI_TEXT_MAX_OUTPUT_TOKENS") || 12000,
      ),
      text: {
        format: {
          type: "json_schema",
          name: "utbk_questions",
          strict: true,
          schema: this.createQuestionSchema(),
        },
      },
    });

    if (!Array.isArray(response.parsed.questions)) {
      throw new InternalServerErrorException(
        "OpenAI questions payload invalid.",
      );
    }

    return response.parsed.questions
      .slice(0, input.totalQuestions)
      .map((question, index) => ({
        order: index + 1,
        subtestId: input.subtestId,
        subtestName: input.subtestName,
        type: this.pickAllowedType(question.type, input.questionTypes, index),
        subject: question.subject || input.subject,
        topic: question.topic || input.topic,
        difficulty: input.difficulty,
        content: this.cleanText(question.content),
        explanation: this.cleanText(question.explanation),
        correctAnswer: question.correctAnswer,
        options: question.options.map((option, optionIndex) => ({
          label: option.label || String.fromCharCode(65 + optionIndex),
          content: this.cleanText(option.content),
          isCorrect: Boolean(option.isCorrect),
          order: option.order || optionIndex + 1,
        })),
        points: input.difficulty === "HARD" ? 3 : 2,
        imagePrompt: question.imagePrompt,
        videoPrompt: question.videoPrompt,
        prompt,
        rawResponse: {
          source: "openai",
          model,
          question,
          response: response.raw,
        },
        usage: {
          provider: "openai",
          model,
          operation: "question_generation",
          promptTokens: response.usage.inputTokens,
          completionTokens: response.usage.outputTokens,
          totalTokens: response.usage.totalTokens,
          costUsd: estimateOpenAICostUsd(
            this.configService,
            response.usage,
            "text",
          ),
          metadata: {
            subtestName: input.subtestName,
            totalQuestions: input.totalQuestions,
          },
        },
      }));
  }

  private createPrompt(input: QuestionGenerationInput) {
    return [
      `Buat ${input.totalQuestions} draft soal UTBK/Tryout untuk subtest ${input.subtestName}.`,
      `Subject: ${input.subject}. Topic: ${input.topic}. Difficulty: ${input.difficulty}.`,
      `Question types allowed: ${input.questionTypes.join(", ")}.`,
      "Setiap soal harus berbeda stimulus, angka, konteks, dan jawaban.",
      "Jangan gunakan tag HTML seperti <p>, <strong>, atau placeholder.",
      "Gunakan bahasa Indonesia natural, setara UTBK/SNBT.",
      "Untuk PILIHAN_GANDA, buat 5 opsi A-E dan tepat 1 jawaban benar.",
      "Untuk BENAR_SALAH, buat 4 opsi kombinasi benar/salah dan tepat 1 jawaban benar.",
      "Untuk ISIAN_SINGKAT, options harus array kosong dan correctAnswer harus jawaban singkat.",
      "Explanation harus cukup untuk pembahasan siswa.",
    ].join("\n");
  }

  private createQuestionSchema() {
    const optionSchema = {
      type: "object",
      additionalProperties: false,
      properties: {
        label: { type: "string" },
        content: { type: "string" },
        isCorrect: { type: "boolean" },
        order: { type: "number" },
      },
      required: ["label", "content", "isCorrect", "order"],
    };

    return {
      type: "object",
      additionalProperties: false,
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              order: { type: "number" },
              type: { type: "string" },
              subject: { type: "string" },
              topic: { type: "string" },
              content: { type: "string" },
              explanation: { type: "string" },
              correctAnswer: { type: "string" },
              options: { type: "array", items: optionSchema },
              imagePrompt: { type: "string" },
              videoPrompt: { type: "string" },
            },
            required: [
              "order",
              "type",
              "subject",
              "topic",
              "content",
              "explanation",
              "correctAnswer",
              "options",
              "imagePrompt",
              "videoPrompt",
            ],
          },
        },
      },
      required: ["questions"],
    };
  }

  private pickAllowedType(type: string, allowedTypes: string[], index: number) {
    return allowedTypes.includes(type)
      ? type
      : allowedTypes[index % allowedTypes.length] || "PILIHAN_GANDA";
  }

  private cleanText(value: string) {
    return value
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }
}
