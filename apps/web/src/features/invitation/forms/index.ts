import type { CategoryCode } from "@come/shared";
import type { ComponentType } from "react";
import { pernikahanForms } from "./pernikahan";

/**
 * Section forms per category. A new category adds its folder here; the type makes
 * the build fail until it does.
 */
const formsByCategory: Record<CategoryCode, Readonly<Record<string, ComponentType>>> = {
  pernikahan: pernikahanForms,
};

export function getSectionForms(categoryCode: string): Readonly<Record<string, ComponentType>> | undefined {
  return (formsByCategory as Record<string, Readonly<Record<string, ComponentType>>>)[categoryCode];
}
