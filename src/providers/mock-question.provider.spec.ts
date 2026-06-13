import type { Difficulty } from "../../generated/prisma/client";
import { MockQuestionProvider } from "./mock-question.provider";

describe("MockQuestionProvider", () => {
  it("generates Indonesian UTBK-style drafts with usage", async () => {
    const provider = new MockQuestionProvider();

    const drafts = await provider.generateQuestions({
      batchId: "batch-1",
      tryoutId: "tryout-1",
      subtestId: "subtest-1",
      subtestName: "PU",
      subject: "Penalaran Umum",
      topic: "Logika kuantitatif",
      difficulty: "MEDIUM" as Difficulty,
      totalQuestions: 2,
      questionTypes: ["PILIHAN_GANDA"],
    });

    expect(drafts).toHaveLength(2);
    expect(drafts[0].subtestId).toBe("subtest-1");
    expect(drafts[0].subtestName).toBe("PU");
    expect(drafts[0].content).toContain("Pertanyaan");
    expect(drafts[0].options).toHaveLength(5);
    expect(drafts[0].usage.provider).toBe("mock");
    expect(drafts[0].content).not.toBe(drafts[1].content);
  });
});
