import type { Metadata } from "next";
import { RefundPage } from "@/features/landing";

export const metadata: Metadata = { title: "Kebijakan Refund", alternates: { canonical: "/kebijakan-refund" } };

export default function KebijakanRefundPage() {
  return <RefundPage />;
}
