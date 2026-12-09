import { AIExtractedItemSchema, Item, VagueTerm } from "./types";
import { hasVagueWording } from "./rule-engine";
import { z } from "zod";

export type AIItemInput = z.infer<typeof AIExtractedItemSchema>;

/**
 * Normalizes whitespace for resilient substring matching while preserving
 * exact offset resolution on the original input.
 */
export function findExactQuoteOffsets(
  input: string,
  quote: string
): { start: number; end: number; exactQuote: string } | null {
  if (!quote || quote.trim().length === 0) return null;

  // 1. Direct exact match
  const directIdx = input.indexOf(quote);
  if (directIdx !== -1) {
    return {
      start: directIdx,
      end: directIdx + quote.length,
      exactQuote: quote,
    };
  }

  // 2. Case-insensitive exact match
  const lowerInput = input.toLowerCase();
  const lowerQuote = quote.toLowerCase().trim();
  const ciIdx = lowerInput.indexOf(lowerQuote);
  if (ciIdx !== -1) {
    return {
      start: ciIdx,
      end: ciIdx + lowerQuote.length,
      exactQuote: input.slice(ciIdx, ciIdx + lowerQuote.length),
    };
  }

  // 3. Whitespace-normalized match
  const normQuote = quote.trim().replace(/\s+/g, " ");
  const words = normQuote.split(" ").map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length > 0) {
    const pattern = new RegExp(words.join("\\s+"), "i");
    const match = pattern.exec(input);
    if (match) {
      return {
        start: match.index,
        end: match.index + match[0].length,
        exactQuote: match[0],
      };
    }
  }

  return null;
}

export interface QuoteGuardResult {
  verifiedItems: Item[];
  removedCount: number;
}

export function applyQuoteGuard(
  aiItems: AIItemInput[],
  input: string,
  vagueTerms: VagueTerm[],
  source: "ai" | "reply" = "ai"
): QuoteGuardResult {
  const verifiedItems: Item[] = [];
  let removedCount = 0;

  aiItems.forEach((raw, idx) => {
    const offsets = findExactQuoteOffsets(input, raw.quote);
    if (!offsets) {
      removedCount++;
      return;
    }

    // Status sanity check: if labelled Confirmed but quote contains vague wording, downgrade to Unclear
    let finalStatus = raw.status;
    let finalReason = raw.reason;
    const vagueMatch = hasVagueWording(offsets.exactQuote, vagueTerms);
    if (finalStatus === "confirmed" && vagueMatch) {
      finalStatus = "unclear";
      finalReason = `Downgraded to Unclear: contains vague term "${vagueMatch.term}" (${vagueMatch.why})`;
    }

    verifiedItems.push({
      id: `${source}-${idx + 1}`,
      category: raw.category,
      status: finalStatus,
      summary: raw.summary,
      quote: offsets.exactQuote,
      start: offsets.start,
      end: offsets.end,
      reason: finalReason,
      priority:
        finalStatus === "confirmed"
          ? null
          : raw.priority ?? (finalStatus === "unclear" ? "P2" : "P1"),
      source,
      slotId: raw.slotId,
      resolvedByReply: source === "reply" && finalStatus === "confirmed",
    });
  });

  return { verifiedItems, removedCount };
}
