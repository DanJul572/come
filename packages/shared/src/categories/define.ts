import type { z } from "zod";
import type {
  AnySectionDefinition,
  CategoryDefinition,
  SectionDefinition,
  TemplateStyle,
  ValidationMode,
} from "./types";

interface SectionInput<TKey extends string, TSchema extends z.ZodType> {
  key: TKey;
  label: string;
  description?: string;
  required: boolean;
  defaultEnabled: boolean;
  /**
   * Builds the section schema for one validation mode. Called twice, so the draft
   * schema and the full schema come from the same code and can never drift apart.
   */
  build: (mode: ValidationMode) => TSchema;
  defaultData: z.output<TSchema>;
}

/** Creates a SectionDefinition whose data type is inferred from its schema. */
export function defineSection<const TKey extends string, TSchema extends z.ZodType>({
  build,
  ...section
}: SectionInput<TKey, TSchema>): SectionDefinition<TKey, z.output<TSchema>> {
  // Safe cast: a schema's parse result IS z.output<TSchema>. TypeScript just cannot
  // prove it for a generic TSchema.
  type Schema = z.ZodType<z.output<TSchema>>;
  return { ...section, draftSchema: build("draft") as Schema, schema: build("full") as Schema };
}

/**
 * Identity function that only exists for typing: it keeps the literal category code, the
 * exact section list (so `ContentOf` knows every section key and data type) and the style
 * codes (so a template can only name a style of its own category).
 */
export function defineCategory<
  const TCode extends string,
  const TSections extends readonly AnySectionDefinition[],
  const TStyles extends readonly TemplateStyle[],
>(category: CategoryDefinition<TCode, TSections, TStyles>): CategoryDefinition<TCode, TSections, TStyles> {
  return category;
}
