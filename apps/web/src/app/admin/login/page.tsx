import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginScreen } from "@/features/auth";

export const metadata: Metadata = { title: "Masuk" };

// LoginScreen reads ?next= with useSearchParams(); Next.js requires a Suspense
// boundary around it so the rest of the page can still be pre-rendered.
export default function LoginPage() {
  return (
    <Suspense>
      <LoginScreen />
    </Suspense>
  );
}
