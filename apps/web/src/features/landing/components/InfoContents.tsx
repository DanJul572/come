import Link from "next/link";
import { formatPhone } from "@come/shared";
import { getServerEnv } from "@/shared/lib/server-env";
import { getContactHref } from "../lib/order";
import { InfoPage } from "./InfoPage";
import { SITE_NAME } from "./SiteShell";

/**
 * Texts of the info pages (docs/features/14-landing-katalog.md §8). DRAFT legal text:
 * the business owner reviews it before production (§11). Keep it in line with
 * docs/features/16-pemesanan-online.md (one payment per invitation, active period, manual refund).
 */

const UPDATED = "11 Desember 2026";

function ContactLine() {
  const { contactWhatsapp, contactEmail } = getServerEnv();
  const href = getContactHref(contactWhatsapp);
  if (!href && !contactEmail) return <Link href="/kontak">halaman Kontak</Link>;
  return (
    <>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          WhatsApp {formatPhone(contactWhatsapp!)}
        </a>
      ) : null}
      {href && contactEmail ? " atau " : null}
      {contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : null}
    </>
  );
}

export function TermsPage() {
  return (
    <InfoPage title="Syarat & Ketentuan" updated={UPDATED}>
      <p>
        Dengan memesan atau memakai layanan {SITE_NAME}, Anda menyetujui syarat dan ketentuan berikut.
      </p>

      <h2>1. Layanan</h2>
      <p>
        {SITE_NAME} menyediakan undangan digital berbasis web yang dapat dibagikan kepada tamu melalui link, beserta
        halaman kelola untuk mencatat tamu, mengirim undangan lewat WhatsApp dari nomor Anda sendiri, dan melihat
        konfirmasi kehadiran (RSVP).
      </p>

      <h2>2. Pemesanan & pembayaran</h2>
      <ul>
        <li>Harga berlaku per undangan sesuai template yang dipilih dan dibayar satu kali, tanpa biaya bulanan.</li>
        <li>Harga yang berlaku adalah harga yang tampil saat pemesanan.</li>
        <li>
          Pembayaran dapat dilakukan melalui admin kami atau secara online melalui mitra pembayaran resmi (Midtrans).
          Kami tidak menyimpan data kartu atau rekening Anda.
        </li>
      </ul>

      <h2>3. Masa aktif</h2>
      <p>
        Undangan dapat dibuka tamu sampai tanggal berakhirnya, umumnya beberapa minggu setelah hari acara. Setelah
        itu undangan tidak dapat dibuka tamu, tetapi data tamu dan RSVP masih bisa Anda lihat di halaman kelola.
        Perpanjangan dapat diminta melalui admin.
      </p>

      <h2>4. Isi undangan</h2>
      <ul>
        <li>Anda bertanggung jawab atas kebenaran isi undangan, termasuk nama, tanggal, foto, dan nomor rekening.</li>
        <li>
          Isi yang melanggar hukum, mengandung SARA, pornografi, atau melanggar hak pihak lain dilarang. Kami berhak
          menonaktifkan undangan yang melanggar ketentuan ini.
        </li>
        <li>Foto yang Anda unggah tetap milik Anda dan hanya dipakai untuk menampilkan undangan.</li>
      </ul>

      <h2>5. Halaman kelola & data tamu</h2>
      <ul>
        <li>
          Link halaman kelola dan PIN bersifat rahasia. Siapa pun yang memiliki keduanya dapat mengelola undangan
          Anda, jadi jangan dibagikan.
        </li>
        <li>
          Data tamu (nama dan nomor WhatsApp) hanya dipakai untuk menyiapkan link dan pesan undangan, dan tidak
          dibagikan kepada pihak lain.
        </li>
      </ul>

      <h2>6. Pembatalan & refund</h2>
      <p>
        Diatur dalam <Link href="/kebijakan-refund">Kebijakan Refund</Link>.
      </p>

      <h2>7. Perubahan ketentuan</h2>
      <p>Ketentuan ini dapat diperbarui sewaktu-waktu. Versi terbaru selalu tersedia di halaman ini.</p>

      <h2>8. Kontak</h2>
      <p>
        Pertanyaan tentang ketentuan ini dapat disampaikan melalui <ContactLine />.
      </p>
    </InfoPage>
  );
}

export function RefundPage() {
  return (
    <InfoPage title="Kebijakan Refund" updated={UPDATED}>
      <p>Kami ingin Anda puas dengan undangan Anda. Berikut ketentuan pembatalan dan pengembalian dana.</p>

      <h2>Refund dapat diajukan jika</h2>
      <ul>
        <li>
          Undangan <strong>belum diterbitkan atau diaktifkan</strong>, dan pengajuan dilakukan paling lambat 7 hari
          sejak pembayaran. Dana dikembalikan penuh, dikurangi biaya transaksi dari penyedia pembayaran (jika ada).
        </li>
        <li>
          Undangan tidak dapat dibuka tamu lebih dari 3 × 24 jam karena gangguan dari pihak kami, dan tidak dapat
          kami perbaiki.
        </li>
      </ul>

      <h2>Refund tidak dapat diajukan jika</h2>
      <ul>
        <li>Undangan sudah diterbitkan atau diaktifkan dan dapat dibuka tamu.</li>
        <li>Masa aktif undangan sudah berakhir.</li>
        <li>Undangan dinonaktifkan karena melanggar Syarat & Ketentuan.</li>
      </ul>

      <h2>Cara mengajukan</h2>
      <ol>
        <li>
          Hubungi kami melalui <ContactLine /> dengan menyebutkan nama pemesan, nomor WhatsApp, dan kode pesanan
          (jika membayar online).
        </li>
        <li>Kami memeriksa pengajuan paling lambat 3 hari kerja.</li>
        <li>
          Jika disetujui, dana dikembalikan paling lambat 14 hari kerja melalui metode pembayaran asal atau rekening
          yang Anda berikan.
        </li>
      </ol>
    </InfoPage>
  );
}

export function ContactPage() {
  const { contactWhatsapp, contactEmail } = getServerEnv();
  const href = getContactHref(contactWhatsapp);
  return (
    <InfoPage title="Kontak">
      <p>Ada pertanyaan tentang template, pemesanan, atau undangan Anda? Hubungi kami:</p>
      {href || contactEmail ? (
        <ul>
          {href ? (
            <li>
              WhatsApp:{" "}
              <a href={href} target="_blank" rel="noopener noreferrer">
                {formatPhone(contactWhatsapp!)}
              </a>
            </li>
          ) : null}
          {contactEmail ? (
            <li>
              Email: <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </li>
          ) : null}
        </ul>
      ) : (
        <p>Informasi kontak akan segera tersedia.</p>
      )}
    </InfoPage>
  );
}
