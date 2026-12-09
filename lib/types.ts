import { z } from "zod";

export const ProjectTypeSchema = z.enum([
  "auto",
  "website",
  "app",
  "design",
  "content",
  "marketing",
  "other",
]);
export type ProjectType = z.infer<typeof ProjectTypeSchema>;

export const ConcreteProjectTypeSchema = z.enum([
  "website",
  "app",
  "design",
  "content",
  "marketing",
  "other",
]);
export type ConcreteProjectType = z.infer<typeof ConcreteProjectTypeSchema>;

export const ItemCategorySchema = z.enum([
  "deliverable",
  "feature",
  "constraint",
  "date",
  "responsibility",
  "style",
  "content",
  "technical",
  "budget",
  "process",
  "acceptance",
]);
export type ItemCategory = z.infer<typeof ItemCategorySchema>;

export const ItemStatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type ItemStatus = z.infer<typeof ItemStatusSchema>;

export const PrioritySchema = z.enum(["P1", "P2", "P3"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const ItemSourceSchema = z.enum(["rule", "ai", "checklist", "reply"]);
export type ItemSource = z.infer<typeof ItemSourceSchema>;

export const ItemSchema = z.object({
  id: z.string(),
  category: ItemCategorySchema,
  status: ItemStatusSchema,
  summary: z.string(),
  quote: z.string().nullable(),
  start: z.number().int().nullable(),
  end: z.number().int().nullable(),
  reason: z.string(),
  priority: PrioritySchema.nullable(),
  source: ItemSourceSchema,
  slotId: z.string().optional(),
  resolvedByReply: z.boolean().optional(),
});
export type Item = z.infer<typeof ItemSchema>;

export const VagueTermSchema = z.object({
  term: z.string(),
  cueType: z.string(),
  start: z.number().int(),
  end: z.number().int(),
  why: z.string(),
  clarify: z.string(),
});
export type VagueTerm = z.infer<typeof VagueTermSchema>;

export const BriefFieldSchema = z.object({
  field: z.string(),
  value: z.string(),
  itemId: z.string().nullable(),
  unclearNotes: z.array(z.string()).optional(),
  resolvedByReply: z.boolean().optional(),
});
export type BriefField = z.infer<typeof BriefFieldSchema>;

export const ChecklistRowSchema = z.object({
  id: z.string(),
  label: z.string(),
  state: z.enum(["confirmed", "tbc"]),
  itemId: z.string().nullable(),
});
export type ChecklistRow = z.infer<typeof ChecklistRowSchema>;

export const QuestionSchema = z.object({
  id: z.string(),
  text: z.string(),
  why: z.string(),
  priority: PrioritySchema,
  itemId: z.string(),
  quote: z.string().nullable().optional(),
});
export type Question = z.infer<typeof QuestionSchema>;

export const ReviewRequestSchema = z.object({
  text: z.string().min(20).max(8000),
  projectType: ProjectTypeSchema.default("auto"),
  replyText: z.string().max(8000).optional(),
  previousItems: z.array(ItemSchema).optional(),
});
export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;

export const ReviewResponseSchema = z.object({
  mode: z.enum(["ai", "backup"]),
  projectType: ConcreteProjectTypeSchema,
  items: z.array(ItemSchema),
  vagueTerms: z.array(VagueTermSchema),
  brief: z.array(BriefFieldSchema),
  checklist: z.array(ChecklistRowSchema),
  questions: z.array(QuestionSchema),
  removedCount: z.number().int(),
  nonEnglishWarning: z.boolean().optional(),
});
export type ReviewResponse = z.infer<typeof ReviewResponseSchema>;

export const AIExtractedItemSchema = z.object({
  category: ItemCategorySchema,
  status: z.enum(["confirmed", "unclear"]),
  summary: z.string().min(1),
  quote: z.string().min(1),
  reason: z.string().min(1),
  priority: PrioritySchema.nullable().optional(),
  slotId: z.string().optional(),
});

export const AIExtractionOutputSchema = z.object({
  projectType: ConcreteProjectTypeSchema.optional(),
  items: z.array(AIExtractedItemSchema),
  extraVagueTerms: z
    .array(
      z.object({
        term: z.string().min(1),
        why: z.string().min(1),
        clarify: z.string().min(1),
      })
    )
    .optional(),
});
export type AIExtractionOutput = z.infer<typeof AIExtractionOutputSchema>;
