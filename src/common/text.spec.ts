import { stripHtmlToText } from "./text";

describe("stripHtmlToText", () => {
  it("removes HTML tags and decodes common entities", () => {
    expect(
      stripHtmlToText(
        "<p>Pembahasan &amp; langkah <strong>jawaban</strong>.</p>",
      ),
    ).toBe("Pembahasan & langkah jawaban.");
  });
});
