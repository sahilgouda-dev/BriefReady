import vagueLexicon from "@/data/vague-lexicon.json";
import checklistsData from "@/data/checklists.json";
import {
  ConcreteProjectType,
  Item,
  ItemCategory,
  Priority,
  VagueTerm,
} from "./types";

export interface SentenceSpan {
  text: string;
  start: number;
  end: number;
}

export function splitSentencesWithOffsets(input: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  const regex = /[^.!?\n]+[.!?]?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue;
    const leadingSpaces = raw.indexOf(trimmed);
    const start = match.index + leadingSpaces;
    const end = start + trimmed.length;
    spans.push({ text: trimmed, start, end });
  }
  return spans;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function detectVagueTerms(input: string): VagueTerm[] {
  const found: VagueTerm[] = [];
  const seenSpans = new Set<string>();

  for (const group of vagueLexicon) {
    for (const example of group.examples) {
      const pattern = new RegExp(`\\b${escapeRegExp(example)}\\b`, "gi");
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(input)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        const key = `${start}:${end}`;
        if (!seenSpans.has(key)) {
          seenSpans.add(key);
          found.push({
            term: match[0],
            cueType: group.cueType,
            start,
            end,
            why: group.why,
            clarify: group.clarify,
          });
        }
      }
    }
  }

  return found.sort((a, b) => a.start - b.start);
}

export function detectProjectType(input: string): ConcreteProjectType {
  const lower = input.toLowerCase();
  const scores: Record<ConcreteProjectType, number> = {
    website: 0,
    app: 0,
    design: 0,
    content: 0,
    marketing: 0,
    other: 0,
  };

  if (/\b(website|web site|landing page|wordpress|webflow|shopify|homepage|pages)\b/.test(lower)) {
    scores.website += 3;
  }
  if (/\b(app|mobile app|ios|android|flutter|react native|screens|dashboard|saas)\b/.test(lower)) {
    scores.app += 3;
  }
  if (/\b(logo|brand|branding|figma|ui\/ux|illustration|poster|flyer|colours|colors)\b/.test(lower)) {
    scores.design += 3;
  }
  if (/\b(blog|article|articles|copywriting|content|words|newsletter|script|ebook)\b/.test(lower)) {
    scores.content += 3;
  }
  if (/\b(marketing|seo|ads|campaign|social media|leads|conversion|funnel)\b/.test(lower)) {
    scores.marketing += 3;
  }

  let best: ConcreteProjectType = "other";
  let maxScore = 0;
  for (const [type, score] of Object.entries(scores) as [ConcreteProjectType, number][]) {
    if (score > maxScore) {
      maxScore = score;
      best = type;
    }
  }
  return best;
}

export function hasVagueWording(quote: string, vagueTerms: VagueTerm[]): VagueTerm | undefined {
  const lowerQuote = quote.toLowerCase();
  return vagueTerms.find((vt) => lowerQuote.includes(vt.term.toLowerCase()));
}

export function runRuleExtractor(
  input: string,
  vagueTerms: VagueTerm[],
  idPrefix = "rule"
): Item[] {
  const sentences = splitSentencesWithOffsets(input);
  const items: Item[] = [];
  let idx = 1;

  const addItem = (
    category: ItemCategory,
    status: "confirmed" | "unclear",
    summary: string,
    quote: string,
    start: number,
    end: number,
    reason: string,
    priority: Priority | null,
    slotId?: string
  ) => {
    // Prevent duplicate quotes for the same category
    if (items.some((it) => it.category === category && it.quote === quote)) {
      return;
    }
    items.push({
      id: `${idPrefix}-${idx++}`,
      category,
      status,
      summary,
      quote,
      start,
      end,
      reason,
      priority,
      source: "rule",
      slotId,
    });
  };

  for (const s of sentences) {
    const text = s.text;

    // 1. Budget / Money
    const moneyMatch = text.match(/(?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:usd|eur|gbp|inr))/i);
    if (moneyMatch) {
      addItem(
        "budget",
        "confirmed",
        `Budget: ${moneyMatch[0]}`,
        s.text,
        s.start,
        s.end,
        "Explicit budget amount stated",
        null,
        "budget"
      );
    }

    // 2. Explicit Dates
    const dateMatch = text.match(
      /\b(?:\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?|\d{4}-\d{2}-\d{2})\b/i
    );
    if (dateMatch) {
      addItem(
        "date",
        "confirmed",
        `Target date: ${dateMatch[0]}`,
        s.text,
        s.start,
        s.end,
        "Specific date stated",
        null,
        "deadline"
      );
    }

    // 3. Explicit Scope / Quantities (e.g., "4 blog articles", "5 pages", "1,200 words", "2 revision rounds")
    const qtyMatch = text.match(/\b(\d[\d,]*)\s+(pages?|screens?|articles?|posts?|words?|concepts?|revisions?|rounds?)\b/i);
    if (qtyMatch) {
      const unit = qtyMatch[2].toLowerCase();
      const isRevision = unit.startsWith("revision") || unit.startsWith("round");
      addItem(
        isRevision ? "process" : "deliverable",
        "confirmed",
        `${qtyMatch[1]} ${qtyMatch[2]}`,
        s.text,
        s.start,
        s.end,
        "Specific quantity stated",
        null,
        isRevision ? "revisions_approval" : "scope_size"
      );
    }

    // 4. Explicit Platforms / Deliverables
    const platformMatch = text.match(/\b(iOS and Android|iOS|Android|WordPress|Webflow|Shopify|React|Next\.js|Flutter|website|mobile app|web app|logo|brand colours|blog articles)\b/i);
    if (platformMatch) {
      const vt = hasVagueWording(s.text, vagueTerms);
      // If the sentence is mainly about a deliverable, mark deliverable as confirmed if specific, or unclear if soft commitment
      const isSoft = /\b(maybe|if possible|might|probably)\b/i.test(s.text);
      addItem(
        "deliverable",
        isSoft ? "unclear" : "confirmed",
        platformMatch[0],
        s.text,
        s.start,
        s.end,
        isSoft ? "Soft commitment wording used" : "Explicit deliverable or platform stated",
        isSoft ? "P1" : null,
        "deliverable_type"
      );
      if (vt && !isSoft) {
        addItem(
          "style",
          "unclear",
          `${vt.cueType}: "${vt.term}"`,
          vt.term,
          vt.start,
          vt.end,
          vt.why,
          "P2"
        );
      }
    }
  }

  // Also ensure every detected vague term has an Unclear item if not already represented
  for (const vt of vagueTerms) {
    const alreadyCovered = items.some(
      (it) =>
        it.status === "unclear" &&
        it.start !== null &&
        it.end !== null &&
        vt.start >= it.start &&
        vt.end <= it.end
    );
    if (!alreadyCovered) {
      const isTime = vt.cueType === "Relative time";
      const isCost = vt.cueType === "Hedged cost";
      const isSize = vt.cueType === "Simplicity / size" || vt.cueType === "Quantifiers without numbers";
      const category: ItemCategory = isTime
        ? "date"
        : isCost
        ? "budget"
        : isSize
        ? "deliverable"
        : "style";
      const priority: Priority = isTime || isCost || isSize ? "P1" : "P2";
      const slotId = isTime
        ? "deadline"
        : isCost
        ? "budget"
        : isSize
        ? "scope_size"
        : undefined;

      addItem(
        category,
        "unclear",
        `${vt.cueType}: "${vt.term}"`,
        vt.term,
        vt.start,
        vt.end,
        vt.why,
        priority,
        slotId
      );
    }
  }

  return items;
}

export function findMissingChecklistItems(
  projectType: ConcreteProjectType,
  existingItems: Item[],
  fullText: string
): Item[] {
  const missing: Item[] = [];
  const lowerText = fullText.toLowerCase();

  for (const slot of checklistsData) {
    const applies =
      slot.appliesTo.includes("all") || slot.appliesTo.includes(projectType);
    if (!applies) continue;

    // A slot is covered if any Confirmed or Unclear item references its slotId
    // OR if any Confirmed/Unclear item's category + quote/summary matches its keywords
    const coveredByItem = existingItems.some((it) => {
      if (it.status === "missing") return false;
      if (it.slotId === slot.id) return true;
      if (it.category === slot.category) {
        const combined = `${it.summary} ${it.quote ?? ""}`.toLowerCase();
        return slot.keywords.some((kw) => combined.includes(kw));
      }
      return false;
    });

    // Also check if an explicit confirmed item in the text covers it
    const coveredByKeywordInConfirmed = existingItems.some((it) => {
      if (it.status !== "confirmed") return false;
      const combined = `${it.summary} ${it.quote ?? ""}`.toLowerCase();
      return slot.keywords.some((kw) => combined.includes(kw));
    });

    if (!coveredByItem && !coveredByKeywordInConfirmed) {
      // Double check if it's a P3/P2 slot that was explicitly mentioned in text
      const mentionedInText =
        slot.priority !== "P1" &&
        slot.keywords.some((kw) => lowerText.includes(kw));
      if (mentionedInText) continue;

      missing.push({
        id: `missing-${slot.id}`,
        category: slot.category as ItemCategory,
        status: "missing",
        summary: slot.slot,
        quote: null,
        start: null,
        end: null,
        reason: `Not addressed in request (${slot.slot})`,
        priority: slot.priority as Priority,
        source: "checklist",
        slotId: slot.id,
      });
    }
  }

  return missing;
}
