import type { Metadata } from "next";
import { DemoEditorView } from "@/features/invitation";

export const metadata: Metadata = { title: "Undangan Demo" };

export default async function CategoryDemoPage({ params }: PageProps<"/admin/kategori/[code]/demo">) {
  const { code } = await params;
  return <DemoEditorView categoryCode={code} />;
}
