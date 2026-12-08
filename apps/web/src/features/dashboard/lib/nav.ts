export interface NavItem {
  label: string;
  href: string;
}

/**
 * Sidebar menu (docs/features/13-dashboard-admin.md §6). Only pages that already exist
 * are listed; Musik is added together with its feature.
 */
export const ADMIN_NAV: readonly NavItem[] = [
  { label: "Ringkasan", href: "/admin" },
  { label: "Undangan", href: "/admin/undangan" },
  { label: "Template", href: "/admin/template" },
  { label: "Kategori", href: "/admin/kategori" },
  { label: "Akun", href: "/admin/akun" },
];

/**
 * "/admin" is active only on itself (every admin page starts with /admin);
 * other items are also active on their sub-pages, e.g. /admin/kategori/pernikahan.
 */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}
