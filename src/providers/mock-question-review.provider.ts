import { Injectable } from "@nestjs/common";
import {
  QuestionReviewInput,
  QuestionReviewProvider,
  QuestionReviewResult,
} from "./interfaces";

@Injectable()
export class MockQuestionReviewProvider implements QuestionReviewProvider {
  async reviewQuestion(
    input: QuestionReviewInput,
  ): Promise<QuestionReviewResult> {
    const hasAnswer =
      input.type === "ISIAN_SINGKAT"
        ? Boolean(input.correctAnswer?.trim())
        : input.options.some((option) => option.isCorrect);
    const hasEnoughOptions =
      input.type === "ISIAN_SINGKAT" || input.options.length >= 4;
    const hasExplanation =
      input.explanation.replace(/<[^>]+>/g, "").length > 45;
    const hasRawPlaceholder = /lorem|placeholder|data \d+\.\d+/i.test(
      `${input.content} ${input.explanation}`,
    );
    const score =
      70 +
      (hasAnswer ? 8 : 0) +
      (hasEnoughOptions ? 7 : 0) +
      (hasExplanation ? 8 : 0) +
      (hasRawPlaceholder ? -20 : 5);
    const approved = score >= 80;
    const prompt = [
      `Review kualitas soal UTBK ${input.subtestName || input.subject}.`,
      `Cek kesesuaian topik ${input.topic}, jawaban, opsi, pembahasan, dan variasi stimulus.`,
      `Nomor draft: ${input.order}.`,
    ].join(" ");

    return {
      approved,
      score,
      qcNotes: approved
        ? `AI review mock: lolos QC (${score}/100). Soal sesuai ${input.subtestName || input.subject}, jawaban tersedia, opsi valid, dan pembahasan cukup jelas.`
        : `AI review mock: perlu revisi (${score}/100). Cek kembali jawaban, opsi, atau placeholder pada konten.`,
      prompt,
      rawResponse: {
        source: "mock",
        reviewer: "mock-utbk-reviewer-v1",
        approved,
        score,
        checks: {
          hasAnswer,
          hasEnoughOptions,
          hasExplanation,
          hasRawPlaceholder,
        },
      },
      usage: this.createUsage(input, score),
    };
  }

  private createUsage(input: QuestionReviewInput, score: number) {
    const promptTokens = 260 + input.order * 3;
    const completionTokens = 140 + Math.round(score / 2);

    return {
      provider: "mock",
      model: "mock-utbk-reviewer-v1",
      operation: "question_review",
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
      costUsd: Number((0.0007 + input.order * 0.00003).toFixed(6)),
      metadata: {
        demo: true,
        subtestName: input.subtestName,
        score,
      },
    };
  }
}
