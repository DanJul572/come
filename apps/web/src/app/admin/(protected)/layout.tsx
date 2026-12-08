import { Suspense, type ReactNode } from "react";
import { AdminGuard } from "@/features/auth";
import { AdminLayout } from "@/features/dashboard";

/**
 * Every page inside the (protected) route group requires a logged-in admin.
 * The parentheses keep "(protected)" out of the URL: /admin/akun, not /admin/protected/akun.
 * Suspense is required because AdminGuard reads the query string (useSearchParams).
 */
export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AdminGuard>
        <AdminLayout>{children}</AdminLayout>
      </AdminGuard>
    </Suspense>
  );
}
