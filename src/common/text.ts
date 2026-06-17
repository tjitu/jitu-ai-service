const blockTagPattern =
  /<\/?(?:p|div|br|li|ul|ol|section|article|h[1-6])\b[^>]*>/gi;
const tagPattern = /<[^>]+>/g;

const htmlEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

const decodeCodePoint = (value: number, fallback: string) =>
  Number.isFinite(value) && value >= 0 && value <= 0x10ffff
    ? String.fromCodePoint(value)
    : fallback;

const decodeHtmlEntities = (value: string) =>
  value.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (entity, code: string) => {
    const normalizedCode = code.toLowerCase();

    if (normalizedCode.startsWith("#x")) {
      const parsed = Number.parseInt(normalizedCode.slice(2), 16);
      return decodeCodePoint(parsed, entity);
    }

    if (normalizedCode.startsWith("#")) {
      const parsed = Number.parseInt(normalizedCode.slice(1), 10);
      return decodeCodePoint(parsed, entity);
    }

    return htmlEntities[normalizedCode] ?? entity;
  });

export const stripHtmlToText = (value: string) => {
  if (!value) return value;

  return decodeHtmlEntities(
    value
      .replace(blockTagPattern, " ")
      .replace(tagPattern, "")
      .replace(/\s+/g, " ")
      .trim(),
  );
};
