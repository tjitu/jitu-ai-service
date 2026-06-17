import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  QuestionReviewInput,
  QuestionReviewProvider,
  QuestionReviewResult,
} from "./interfaces";
import { OpenAIClient } from "./openai-client";
import { estimateOpenAICostUsd } from "./openai-usage";

interface OpenAIReviewResponse {
  approved: boolean;
  score: number;
  qcNotes: string;
}

@Injectable()
export class OpenAIQuestionReviewProvider implements QuestionReviewProvider {
  constructor(private readonly configService: ConfigService) {}

  async reviewQuestion(
    input: QuestionReviewInput,
  ): Promise<QuestionReviewResult> {
    const model =
      this.configService.get("OPENAI_REVIEW_MODEL") ||
      this.configService.get("OPENAI_TEXT_MODEL") ||
      "gpt-4.1-mini";
    const prompt = this.createPrompt(input);
    const client = new OpenAIClient(
      this.configService.get("OPENAI_API_KEY") || "",
    );

    const response = await client.createResponse<OpenAIReviewResponse>({
      model,
      input: [
        {
          role: "system",
          content:
            "Anda adalah reviewer akademik UTBK/SNBT. Review soal secara ketat dan objektif.",
        },
        { role: "user", content: prompt },
      ],
      max_output_tokens: Number(
        this.configService.get("OPENAI_REVIEW_MAX_OUTPUT_TOKENS") || 1800,
      ),
      text: {
        format: {
          type: "json_schema",
          name: "utbk_question_review",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              approved: { type: "boolean" },
              score: { type: "number" },
              qcNotes: { type: "string" },
            },
            required: ["approved", "score", "qcNotes"],
          },
        },
      },
    });

    return {
      approved: response.parsed.approved,
      score: response.parsed.score,
      qcNotes: response.parsed.qcNotes,
      prompt,
      rawResponse: {
        source: "openai",
        model,
        response: response.raw,
        review: response.parsed,
      },
      usage: {
        provider: "openai",
        model,
        operation: "question_review",
        promptTokens: response.usage.inputTokens,
        completionTokens: response.usage.outputTokens,
        totalTokens: response.usage.totalTokens,
        costUsd: estimateOpenAICostUsd(
          this.configService,
          response.usage,
          "text",
        ),
        metadata: {
          draftId: input.draftId,
          score: response.parsed.score,
        },
      },
    };
  }

  private createPrompt(input: QuestionReviewInput) {
    return [
      `Review draft soal #${input.order} untuk ${input.subtestName || input.subject}.`,
      `Type: ${input.type}. Topic: ${input.topic}. Difficulty: ${input.difficulty}.`,
      `Content: ${input.content}`,
      `Options: ${JSON.stringify(input.options)}`,
      `Correct answer: ${input.correctAnswer || "-"}`,
      `Explanation: ${input.explanation}`,
      "Cek validitas jawaban, ketepatan konsep, kejelasan stimulus, opsi pengecoh, dan kelayakan UTBK.",
      "Approve hanya jika soal siap masuk QC/publish. Beri qcNotes singkat dalam bahasa Indonesia.",
    ].join("\n");
  }
}
