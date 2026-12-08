import type { Metadata } from "next";
import { CategoryDetailView } from "@/features/category";

export const metadata: Metadata = { title: "Kategori" };

export default async function CategoryDetailPage({ params }: PageProps<"/admin/kategori/[code]">) {
  const { code } = await params;
  return <CategoryDetailView code={code} />;
}
