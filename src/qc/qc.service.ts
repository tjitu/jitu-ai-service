import { Injectable } from "@nestjs/common";

@Injectable()
export class QcService {
  calculateDraftSignals(draft: {
    content?: string | null;
    explanation?: string | null;
    options?: unknown;
  }) {
    const options = Array.isArray(draft.options) ? draft.options : [];

    return {
      hasContent: Boolean(draft.content?.trim()),
      hasExplanation: Boolean(draft.explanation?.trim()),
      optionCount: options.length,
      hasEnoughOptions: options.length === 0 || options.length >= 4,
    };
  }
}
