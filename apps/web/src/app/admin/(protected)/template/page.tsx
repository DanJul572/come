import type { Metadata } from "next";
import { TemplateTable } from "@/features/template";

export const metadata: Metadata = { title: "Template" };

export default function TemplatesPage() {
  return <TemplateTable />;
}
