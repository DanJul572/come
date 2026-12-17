import type { Metadata } from "next";
import { CATALOG_METADATA, CatalogPage } from "@/features/landing";

export const metadata: Metadata = CATALOG_METADATA;

/** `/katalog`: every template for sale, filtered by ?kategori= and ?gaya= (docs/features/18-katalog-gaya.md). */
export default async function KatalogPage({ searchParams }: PageProps<"/katalog">) {
  const { kategori, gaya } = await searchParams;
  return <CatalogPage searchParams={{ kategori, gaya }} />;
}
