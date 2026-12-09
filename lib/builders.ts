import {
  BriefField,
  ChecklistRow,
  Item,
  ItemCategory,
  Priority,
  Question,
  VagueTerm,
} from "./types";

const BRIEF_FIELD_MAP: Array<{
  field: string;
  categories: ItemCategory[];
}> = [
  { field: "Project summary", categories: ["deliverable"] },
  { field: "Deliverables", categories: ["deliverable"] },
  { field: "Features", categories: ["feature"] },
  { field: "Pages/Screens", categories: ["deliverable", "feature"] },
  { field: "Content", categories: ["content"] },
  { field: "Design/Style", categories: ["style"] },
  { field: "Technical constraints", categories: ["technical", "constraint"] },
  { field: "Dates and milestones", categories: ["date"] },
  { field: "Responsibilities", categories: ["responsibility"] },
  { field: "Budget", categories: ["budget"] },
  { field: "Revisions and approval", categories: ["process"] },
  { field: "Definition of done", categories: ["acceptance"] },
];

export function buildBrief(items: Item[]): BriefField[] {
  return BRIEF_FIELD_MAP.map(({ field, categories }) => {
    const matchingConfirmed = items.filter(
      (item) =>
        item.status === "confirmed" && categories.includes(item.category)
    );
    const matchingUnclear = items.filter(
      (item) =>
        item.status === "unclear" && categories.includes(item.category)
    );

    const unclearNotes = matchingUnclear
      .filter((u) => u.quote)
      .map((u) => `Client wrote "${u.quote}" — needs clarification`);

    if (matchingConfirmed.length === 0) {
      return {
        field,
        value: "To be confirmed",
        itemId: null,
        unclearNotes: unclearNotes.length > 0 ? unclearNotes : undefined,
      };
    }

    // For Project summary, use the first confirmed deliverable
    const primary = matchingConfirmed[0];
    const value =
      field === "Project summary"
        ? primary.summary
        : matchingConfirmed.map((i) => i.summary).join("; ");

    return {
      field,
      value,
      itemId: primary.id,
      unclearNotes: unclearNotes.length > 0 ? unclearNotes : undefined,
      resolvedByReply: matchingConfirmed.some((i) => i.resolvedByReply),
    };
  });
}

export function buildChecklist(items: Item[]): ChecklistRow[] {
  const rows: ChecklistRow[] = [];
  const confirmedDeliverables = items.filter(
    (i) =>
      i.status === "confirmed" &&
      (i.category === "deliverable" || i.category === "feature")
  );

  for (const item of confirmedDeliverables) {
    rows.push({
      id: `chk-${item.id}`,
      label: item.summary,
      state: "confirmed",
      itemId: item.id,
    });
  }

  const missingDeliverables = items.filter(
    (i) =>
      i.status === "missing" &&
      (i.category === "deliverable" || i.category === "feature")
  );

  for (const item of missingDeliverables) {
    rows.push({
      id: `chk-${item.id}`,
      label: `${item.summary}: To be confirmed`,
      state: "tbc",
      itemId: item.id,
    });
  }

  if (rows.length === 0) {
    rows.push({
      id: "chk-default-tbc",
      label: "Deliverables: To be confirmed",
      state: "tbc",
      itemId: "none",
    });
  }

  return rows;
}

const DEFAULT_WHY_BY_CATEGORY: Record<ItemCategory, string> = {
  deliverable: "Without knowing the exact outputs, we cannot scope or price the work.",
  feature: "Knowing which features are required on day one prevents scope creep.",
  constraint: "Constraints affect architecture, timeline, and feasibility.",
  date: "Without a fixed deadline or milestone, I cannot schedule this.",
  responsibility: "Clarifies who provides assets, text, and approvals.",
  style: "Subjective style words mean different things to different people.",
  content: "Waiting on client content is the most common cause of project delays.",
  technical: "Platform and hosting choices affect effort and compatibility.",
  budget: "Helps align the proposed solution with what you plan to invest.",
  process: "Clear revision limits and approval steps keep the project on track.",
  acceptance: "Defines how we both agree the work is complete.",
};

export function buildQuestions(
  items: Item[],
  vagueTerms: VagueTerm[]
): Question[] {
  const rawQuestions: Question[] = [];
  const seenTexts = new Set<string>();

  const unclearOrMissing = items.filter(
    (i) => i.status === "unclear" || i.status === "missing"
  );

  for (const item of unclearOrMissing) {
    let text = item.summary;
    let why = item.reason || DEFAULT_WHY_BY_CATEGORY[item.category];

    if (item.status === "unclear" && item.quote) {
      // Check if a vague term matches this quote
      const matchingVague = vagueTerms.find((v) =>
        item.quote!.toLowerCase().includes(v.term.toLowerCase())
      );
      if (matchingVague) {
        text = matchingVague.clarify;
        why = `You wrote "${item.quote}" — ${matchingVague.why.toLowerCase()}.`;
      } else if (!text.endsWith("?")) {
        text = `Could you clarify what you mean by "${item.quote}"?`;
      }
    } else if (item.status === "missing") {
      if (!text.endsWith("?")) {
        text = `Could you confirm ${text.toLowerCase()}?`;
      }
    }

    const normalized = text.toLowerCase().trim();
    if (seenTexts.has(normalized)) continue;
    seenTexts.add(normalized);

    rawQuestions.push({
      id: `q-${item.id}`,
      text,
      why,
      priority: item.priority ?? "P2",
      itemId: item.id,
      quote: item.quote,
    });
  }

  // Sort by priority: P1, P2, P3
  const order: Record<Priority, number> = { P1: 1, P2: 2, P3: 3 };
  rawQuestions.sort((a, b) => order[a.priority] - order[b.priority]);

  // Cap P1 at 5; extra P1 items roll into P2 (PRD Section 14)
  let p1Count = 0;
  return rawQuestions.map((q) => {
    if (q.priority === "P1") {
      p1Count++;
      if (p1Count > 5) {
        return { ...q, priority: "P2" as Priority };
      }
    }
    return q;
  });
}
