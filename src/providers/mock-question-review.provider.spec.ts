import type { Difficulty } from "../../generated/prisma/client";
import { MockQuestionReviewProvider } from "./mock-question-review.provider";
import { MockQuestionProvider } from "./mock-question.provider";

describe("MockQuestionReviewProvider", () => {
  it("auto-approves valid generated drafts with review usage", async () => {
    const questionProvider = new MockQuestionProvider();
    const reviewProvider = new MockQuestionReviewProvider();
    const [draft] = await questionProvider.generateQuestions({
      batchId: "batch-1",
      tryoutId: "tryout-1",
      subtestId: "subtest-1",
      subtestName: "PU",
      subject: "Penalaran Umum",
      topic: "Penalaran Induktif, Deduktif, dan Kuantitatif",
      difficulty: "MEDIUM" as Difficulty,
      totalQuestions: 1,
      questionTypes: ["PILIHAN_GANDA"],
    });

    const review = await reviewProvider.reviewQuestion({
      batchId: "batch-1",
      draftId: "draft-1",
      order: draft.order,
      subtestName: draft.subtestName,
      type: draft.type,
      subject: draft.subject,
      topic: draft.topic,
      difficulty: draft.difficulty,
      content: draft.content,
      explanation: draft.explanation,
      correctAnswer: draft.correctAnswer,
      options: draft.options,
    });

    expect(review.approved).toBe(true);
    expect(review.qcNotes).toContain("AI review mock");
    expect(review.usage.operation).toBe("question_review");
  });
});
