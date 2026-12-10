import type { Metadata } from "next";
import { DashboardSummaryView } from "@/features/dashboard";

export const metadata: Metadata = { title: "Ringkasan" };

export default function AdminHomePage() {
  return <DashboardSummaryView />;
}
