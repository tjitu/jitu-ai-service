import type { Difficulty } from "../../generated/prisma/client";
import { DemoQuestionProvider } from "./demo-question.provider";

describe("DemoQuestionProvider", () => {
  it("generates Indonesian UTBK-style drafts with usage", async () => {
    const provider = new DemoQuestionProvider();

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
    expect(drafts[0].explanation).not.toMatch(/<[^>]+>/);
    expect(drafts[0].options).toHaveLength(5);
    expect(drafts[0].usage.provider).toBe("demo");
    expect(drafts[0].content).not.toBe(drafts[1].content);
  });

  it("covers all requested question types without raw placeholder text", async () => {
    const provider = new DemoQuestionProvider();

    const drafts = await provider.generateQuestions({
      batchId: "batch-1",
      tryoutId: "tryout-1",
      subtestId: "subtest-pk",
      subtestName: "PK",
      subject: "Pengetahuan Kuantitatif",
      topic: "Numerasi dasar",
      difficulty: "HARD" as Difficulty,
      totalQuestions: 6,
      questionTypes: ["PILIHAN_GANDA", "ISIAN_SINGKAT", "BENAR_SALAH"],
    });

    expect(new Set(drafts.map((draft) => draft.type))).toEqual(
      new Set(["PILIHAN_GANDA", "ISIAN_SINGKAT", "BENAR_SALAH"]),
    );
    expect(new Set(drafts.map((draft) => draft.content)).size).toBe(
      drafts.length,
    );
    expect(drafts.map((draft) => draft.content).join(" ")).not.toMatch(
      /lorem|data \d+\.\d+|placeholder/i,
    );
    expect(drafts.every((draft) => draft.points === 3)).toBe(true);
  });
});
