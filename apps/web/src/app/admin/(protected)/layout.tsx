import { Suspense, type ReactNode } from "react";
import { AdminGuard, AdminHeader } from "@/features/auth";

/**
 * Every page inside the (protected) route group requires a logged-in admin.
 * The parentheses keep "(protected)" out of the URL: /admin/akun, not /admin/protected/akun.
 * Suspense is required because AdminGuard reads the query string (useSearchParams).
 */
export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AdminGuard>
        <div className="min-h-dvh bg-muted/40">
          <AdminHeader />
          <main className="mx-auto w-full max-w-5xl p-4 md:p-6">{children}</main>
        </div>
      </AdminGuard>
    </Suspense>
  );
}
