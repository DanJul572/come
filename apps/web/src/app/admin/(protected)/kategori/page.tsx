import type { Metadata } from "next";
import { CategoryTable } from "@/features/category";

export const metadata: Metadata = { title: "Kategori" };

export default function CategoriesPage() {
  return <CategoryTable />;
}
