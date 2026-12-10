/** Limits and messages of the guest list (docs/features/08-tamu.md §5). */

/** Rule 6. */
export const GUEST_MAX_PER_INVITATION = 1000;
/** Rule 1. */
export const GUEST_NAME_MAX_LENGTH = 100;

/** Rule 9: the CSV file. */
export const GUEST_IMPORT_MAX_BYTES = 1024 * 1024;
export const GUEST_IMPORT_MAX_ROWS = 1000;
/** Rule 18: failed rows shown on screen; the rest is only in the downloaded file. */
export const GUEST_IMPORT_REPORT_MAX_ROWS = 100;

/** Rule 22. */
export const GUEST_PAGE_SIZE_DEFAULT = 10;
export const GUEST_PAGE_SIZE_MAX = 100;
/** Rule 21: a shorter search is ignored. */
export const GUEST_SEARCH_MIN_LENGTH = 2;
/** Rule 27. */
export const GUEST_BULK_DELETE_MAX = 1000;

export const GUEST_NOT_FOUND_MESSAGE = "Tamu tidak ditemukan";
export const GUEST_NAME_REQUIRED_MESSAGE = "Nama wajib diisi";
export const GUEST_NAME_TOO_LONG_MESSAGE = `Nama maksimal ${GUEST_NAME_MAX_LENGTH} karakter`;
/** Rule 3. */
export const GUEST_PHONE_TAKEN_MESSAGE = "Nomor sudah terdaftar";
/** Rule 6. */
export const GUEST_LIMIT_MESSAGE = `Melebihi batas 1.000 tamu`;
export const GUEST_LIMIT_REACHED_MESSAGE = `Undangan ini sudah mencapai batas 1.000 tamu`;
/** Rule 24: a customer changing guests of an invitation that is not active. */
export const GUEST_READ_ONLY_MESSAGE = "Undangan sudah berakhir. Data tamu hanya bisa dilihat.";
/** Rule 7: shown in the edit dialog when the number changes. */
export const GUEST_SENT_RESET_NOTICE = "Status kirim akan direset karena nomor berubah.";
/** Rule 25. */
export const GUEST_LINK_INACTIVE_NOTICE = "Link personal baru bisa dibuka tamu setelah undangan aktif.";

/** Rule 9. */
export const GUEST_IMPORT_FILE_REQUIRED_MESSAGE = "Pilih file CSV";
export const GUEST_IMPORT_NOT_CSV_MESSAGE = "File harus berformat .csv";
export const GUEST_IMPORT_TOO_LARGE_MESSAGE = "Ukuran file maksimal 1 MB";
export const GUEST_IMPORT_TOO_MANY_ROWS_MESSAGE = `File berisi lebih dari 1.000 baris data. Pecah menjadi beberapa file.`;
export const GUEST_IMPORT_EMPTY_MESSAGE = "File tidak berisi data tamu";
export const GUEST_IMPORT_UNREADABLE_MESSAGE = "File CSV tidak bisa dibaca. Pastikan file disimpan sebagai CSV.";
/** Rule 15. */
export const GUEST_IMPORT_SCIENTIFIC_MESSAGE =
  "Nomor terbaca sebagai angka oleh Excel. Ubah format kolom nomor_hp menjadi Teks.";
/** Shown under "Unduh contoh" in the import dialog (questionnaire 08 C3). */
export const GUEST_IMPORT_EXCEL_TIP =
  "Di Excel, ubah format kolom nomor_hp menjadi Teks sebelum mengetik nomor, agar angka 0 di depan dan digit nomor tidak hilang.";

export function guestDuplicateInFileMessage(firstRow: number): string {
  return `Nomor duplikat di file (sama dengan baris ${firstRow})`;
}
