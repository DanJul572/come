export interface NavItem {
  label: string;
  href: string;
}

/**
 * Sidebar menu (docs/features/13-dashboard-admin.md §6). Akun lives in the header's account menu.
 */
export const ADMIN_NAV: readonly NavItem[] = [
  { label: "Ringkasan", href: "/admin" },
  { label: "Undangan", href: "/admin/undangan" },
  { label: "Pesanan", href: "/admin/pesanan" },
  { label: "Template", href: "/admin/template" },
  { label: "Kategori", href: "/admin/kategori" },
  { label: "Musik", href: "/admin/musik" },
];

/**
 * "/admin" is active only on itself (every admin page starts with /admin);
 * other items are also active on their sub-pages, e.g. /admin/kategori/pernikahan.
 */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}
