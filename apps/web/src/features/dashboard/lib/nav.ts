import { LayoutDashboard, LayoutTemplate, Mail, Music, ShoppingBag, Tags, type LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Sidebar menu (docs/features/13-dashboard-admin.md §6). Akun lives in the header's account menu.
 */
export const ADMIN_NAV: readonly NavItem[] = [
  { label: "Ringkasan", href: "/admin", icon: LayoutDashboard },
  { label: "Undangan", href: "/admin/undangan", icon: Mail },
  { label: "Pesanan", href: "/admin/pesanan", icon: ShoppingBag },
  { label: "Template", href: "/admin/template", icon: LayoutTemplate },
  { label: "Kategori", href: "/admin/kategori", icon: Tags },
  { label: "Musik", href: "/admin/musik", icon: Music },
];

/**
 * "/admin" is active only on itself (every admin page starts with /admin);
 * other items are also active on their sub-pages, e.g. /admin/kategori/pernikahan.
 */
export function isNavItemActive(href: string, pathname: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}
