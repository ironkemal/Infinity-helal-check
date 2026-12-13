import { z } from "zod";
import type { RuleSet } from "../packages/engine/src/types";

/** packages/engine/src/types.ts ile birebir uyumlu zod şeması. */
export const LangTextSchema = z.object({ tr: z.string().min(1), de: z.string().min(1) });
export const MadhabSchema = z.enum(["hanefi", "safii", "maliki", "hanbeli"]);
export const RuleStatusSchema = z.enum(["haram", "supheli", "bilgi", "temiz"]);
export const CategorySchema = z.enum([
  "domuz",
  "alkol",
  "bocek",
  "hayvansal_kaynak",
  "kesim",
  "deniz",
  "istisna",
  "diger",
]);

export const OverrideSchema = z.object({
  if_near: z.array(z.string()),
  status: RuleStatusSchema,
  category: CategorySchema.optional(),
  reason: LangTextSchema.optional(),
});

export const RuleSchema = z.object({
  id: z.string(),
  name: LangTextSchema,
  category: CategorySchema,
  status: RuleStatusSchema,
  strict_status: RuleStatusSchema.optional(),
  codes: z.array(z.string()).optional(),
  patterns: z.array(z.string()),
  overrides: z.array(OverrideSchema).optional(),
  madhab: z
    .object({
      hanefi: RuleStatusSchema.optional(),
      safii: RuleStatusSchema.optional(),
      maliki: RuleStatusSchema.optional(),
      hanbeli: RuleStatusSchema.optional(),
    })
    .optional(),
  reason: LangTextSchema,
  sources: z.array(z.string()),
  reviewed: z.boolean(),
});

export const RuleSetSchema = z.object({
  version: z.string(),
  rules: z.array(RuleSchema),
});

// Derleme zamanı denetimi: şema ve types.ts her iki yönde atanabilir olmalı.
type Inferred = z.infer<typeof RuleSetSchema>;
export const _schemaToType: RuleSet = {} as Inferred;
export const _typeToSchema: Inferred = {} as RuleSet;
