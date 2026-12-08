export interface CustomerAccess {
  title: string;
  publicUrl: string;
  portalUrl: string;
  pin: string;
}

/**
 * Text the admin copies and sends to the customer after activation ("Salin Semua",
 * docs/features/04-undangan.md §4.3 step 7, and "Salin pesan untuk customer" in the
 * Akses Customer tab, docs/features/11-portal-customer.md §8).
 */
export function buildCustomerAccessMessage({ title, publicUrl, portalUrl, pin }: CustomerAccess): string {
  const heading = title ? `Undangan digital "${title}" sudah aktif.` : "Undangan digital Anda sudah aktif.";
  return [
    heading,
    "",
    "Link undangan:",
    publicUrl,
    "",
    "Halaman kelola (input tamu, kirim undangan lewat WhatsApp, dan lihat kehadiran):",
    portalUrl,
    `PIN: ${pin}`,
    "",
    "Simpan PIN ini dan jangan dibagikan ke orang lain.",
  ].join("\n");
}
