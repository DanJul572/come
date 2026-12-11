import type { CatalogTemplate } from "@come/shared";
import {
  CalendarClock,
  ClipboardCheck,
  Gift,
  Images,
  Link2,
  MapPin,
  MessageCircle,
  Music,
  Palette,
  Send,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { formatRupiah } from "@/shared/lib/format";

/**
 * The static sections of the landing page (docs/features/14-landing-katalog.md §8).
 * Text lives in code, not in the database (§2).
 */

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl sm:mb-10">
      <p className="text-xs tracking-[0.25em] text-clay uppercase">{eyebrow}</p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight font-semibold sm:text-5xl">{title}</h2>
      {children ? <p className="mt-3 text-ink-soft">{children}</p> : null}
    </div>
  );
}

export function Hero({ catalog }: { catalog: CatalogTemplate[] }) {
  const cheapest = catalog.length > 0 ? Math.min(...catalog.map((template) => template.price)) : null;
  const pictures = catalog.slice(0, 2);
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 pt-10 pb-16 sm:pt-16 md:grid-cols-[1.1fr_1fr] md:items-center md:pb-24">
      <div>
        <p className="text-xs tracking-[0.25em] text-clay uppercase">Undangan digital pernikahan</p>
        <h1 className="mt-4 font-display text-[2.6rem] leading-[1.05] font-semibold sm:text-6xl">
          Undangan yang elegan, siap dikirim lewat WhatsApp
        </h1>
        <p className="mt-5 max-w-md text-base text-ink-soft sm:text-lg">
          Pilih desain, isi kisah Anda, lalu kirim link personal ke setiap tamu. Konfirmasi kehadiran tercatat otomatis.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a
            href="#template"
            className="inline-flex h-12 items-center justify-center rounded-full bg-ink px-7 font-medium text-sand hover:bg-ink/85"
          >
            Lihat Template
          </a>
          {cheapest !== null ? (
            <p className="text-sm text-ink-soft">
              Mulai <span className="font-semibold text-ink">{formatRupiah(cheapest)}</span> · sekali bayar
            </p>
          ) : null}
        </div>
      </div>

      {pictures.length > 0 ? (
        <div className="relative mx-auto flex w-full max-w-sm justify-center md:max-w-md" aria-hidden>
          <div className="absolute inset-x-6 top-8 bottom-0 rounded-[2rem] bg-sand-deep" />
          {pictures.map((template, index) => (
            <img
              key={template.slug}
              src={template.thumbnailUrl}
              alt=""
              width={600}
              height={800}
              className={
                index === 0
                  ? "relative z-10 w-[58%] -rotate-3 rounded-2xl shadow-xl ring-1 ring-line"
                  : "relative -ml-[18%] mt-10 w-[52%] rotate-3 rounded-2xl shadow-lg ring-1 ring-line"
              }
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

export function CatalogSection({ children }: { children: ReactNode }) {
  return (
    <section id="template" className="scroll-mt-16 border-t border-line bg-white/60 py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionTitle eyebrow="Katalog" title="Pilih template Anda">
          Buka demo untuk melihat tampilannya di ponsel, lengkap dengan musik dan RSVP.
        </SectionTitle>
        {children}
      </div>
    </section>
  );
}

const STEPS = [
  { icon: Palette, title: "Pilih template", text: "Lihat demo setiap desain dan pilih yang paling sesuai." },
  { icon: Wallet, title: "Pesan & bayar", text: "Sekali bayar per undangan, tanpa biaya bulanan." },
  { icon: Send, title: "Isi & kirim ke tamu", text: "Lengkapi isi undangan, lalu kirim link personal lewat WhatsApp." },
] as const;

export function HowItWorks() {
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionTitle eyebrow="Cara kerja" title="Tiga langkah, selesai" />
        <ol className="grid gap-4 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-line bg-white/70 p-6">
              <div className="flex items-center justify-between">
                <step.icon className="size-6 text-clay" />
                <span className="font-display text-3xl text-ink/20">{String(index + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-6 text-lg font-semibold">{step.title}</h3>
              <p className="mt-1.5 text-sm text-ink-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: Link2, title: "Link personal", text: "Nama tamu tampil di setiap undangan." },
  { icon: MessageCircle, title: "Kirim lewat WhatsApp", text: "Dari nomor Anda sendiri, satu per satu." },
  { icon: ClipboardCheck, title: "RSVP & rekap", text: "Lihat siapa yang hadir dan unduh datanya." },
  { icon: Music, title: "Musik latar", text: "Pilih lagu dari koleksi kami." },
  { icon: Images, title: "Galeri & video", text: "Foto prewedding dan video YouTube." },
  { icon: Gift, title: "Amplop digital", text: "Nomor rekening dan e-wallet, mudah disalin." },
  { icon: MapPin, title: "Peta lokasi", text: "Tamu langsung membuka Google Maps." },
  { icon: CalendarClock, title: "Hitung mundur", text: "Menuju hari bahagia Anda." },
] as const;

export function Features() {
  return (
    <section className="border-y border-line bg-ink py-16 text-sand sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs tracking-[0.25em] text-sand/60 uppercase">Fitur</p>
          <h2 className="mt-3 font-display text-[2rem] leading-tight font-semibold sm:text-5xl">
            Semua yang dibutuhkan undangan Anda
          </h2>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <feature.icon className="size-6 text-[#d9a58f]" />
              <h3 className="mt-3 font-semibold">{feature.title}</h3>
              <p className="mt-1 text-sm text-sand/70">{feature.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Answers that still hold after fitur 16; the ordering answer changes with it. */
const FAQ = [
  {
    question: "Bagaimana cara memesan?",
    answer:
      "Pilih template di katalog lalu tekan Pesan. Tim kami akan membantu lewat WhatsApp sampai undangan Anda siap dikirim.",
  },
  {
    question: "Berapa lama undangan aktif?",
    answer:
      "Undangan aktif sampai tanggal berakhir yang disepakati, umumnya beberapa minggu setelah hari acara. Masa aktif bisa diperpanjang dengan menghubungi kami.",
  },
  {
    question: "Bagaimana cara mengirim undangan ke tamu?",
    answer:
      "Anda mendapat halaman kelola untuk mencatat tamu. Tekan Kirim pada setiap tamu, WhatsApp terbuka dengan pesan dan link personal tamu tersebut, lalu Anda tinggal menekan kirim.",
  },
  {
    question: "Apakah isi undangan bisa direvisi?",
    answer: "Bisa. Selama undangan aktif, isi undangan dapat diperbarui dan perubahan langsung terlihat oleh tamu.",
  },
  {
    question: "Metode pembayaran apa saja?",
    answer: "Transfer bank melalui admin kami. Pembayaran online (QRIS, virtual account, e-wallet) akan segera tersedia.",
  },
  {
    question: "Apakah bisa refund?",
    answer: "Bisa dalam kondisi tertentu. Lihat Kebijakan Refund untuk rinciannya.",
  },
] as const;

export function Faq() {
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-3xl px-5">
        <SectionTitle eyebrow="FAQ" title="Pertanyaan yang sering diajukan" />
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.question} className="group py-1">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-medium [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="text-xl text-clay transition-transform group-open:rotate-45" aria-hidden>
                  +
                </span>
              </summary>
              <p className="pb-4 text-ink-soft">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactCta({ contactHref }: { contactHref: string | null }) {
  if (!contactHref) return null;
  return (
    <section className="px-5 pb-16 sm:pb-24">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 rounded-3xl bg-clay px-6 py-10 text-white sm:flex-row sm:items-center sm:justify-between sm:px-12">
        <div>
          <h2 className="font-display text-3xl leading-tight font-semibold sm:text-4xl">Ingin dibuatkan oleh tim kami?</h2>
          <p className="mt-2 text-white/80">Kirim data dan foto Anda, kami siapkan undangannya.</p>
        </div>
        <a
          href={contactHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-medium text-clay-deep hover:bg-sand"
        >
          <MessageCircle className="size-5" />
          Chat WhatsApp
        </a>
      </div>
    </section>
  );
}
