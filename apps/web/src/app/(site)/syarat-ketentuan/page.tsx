import type { Metadata } from "next";
import { TermsPage } from "@/features/landing";

export const metadata: Metadata = { title: "Syarat & Ketentuan", alternates: { canonical: "/syarat-ketentuan" } };

export default function SyaratKetentuanPage() {
  return <TermsPage />;
}
