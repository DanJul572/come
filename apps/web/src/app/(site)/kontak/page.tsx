import type { Metadata } from "next";
import { ContactPage } from "@/features/landing";

export const metadata: Metadata = { title: "Kontak", alternates: { canonical: "/kontak" } };

export default function KontakPage() {
  return <ContactPage />;
}
