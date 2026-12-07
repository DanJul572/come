import type { Metadata } from "next";
import { AccountSettings } from "@/features/auth";

export const metadata: Metadata = { title: "Akun" };

export default function AccountPage() {
  return <AccountSettings />;
}
