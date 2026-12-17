"use client";

import { WISH_INTRO_EXAMPLE } from "@come/shared";
import { FieldRow, TextField, TextareaField } from "../../components/editor/fields";
import { ContentImageField, ContentImageListField } from "../../components/editor/image-fields";
import { n } from "./path";

/**
 * Forms of the Pernikahan sections that have only plain fields. Field rules:
 * packages/shared/src/categories/pernikahan/sections.ts (docs/features/02-kategori-section.md §5.1).
 */

export function CoverForm() {
  return (
    <>
      <ContentImageField
        name={n("cover.data.foto")}
        label="Foto cover"
        og
        hint="Juga dipakai sebagai gambar saat link undangan dibagikan di WhatsApp."
      />
      <FieldRow>
        <TextField
          name={n("cover.data.tanggalUtama")}
          label="Tanggal utama"
          type="date"
          required
          hint="Tanggal yang tampil di cover dan dipakai sebagai tanggal acara di daftar undangan."
        />
        <TextField
          name={n("cover.data.teksPengantar")}
          label="Teks pengantar"
          maxLength={50}
          placeholder="The Wedding of"
        />
      </FieldRow>
    </>
  );
}

export function PembukaForm() {
  return (
    <>
      <TextField
        name={n("pembuka.data.salam")}
        label="Salam pembuka"
        maxLength={200}
        placeholder="Assalamu'alaikum Warahmatullahi Wabarakatuh"
      />
      <TextareaField name={n("pembuka.data.kutipan")} label="Ayat / doa / kutipan" maxLength={1000} rows={4} required />
      <TextField
        name={n("pembuka.data.sumberKutipan")}
        label="Sumber kutipan"
        maxLength={100}
        placeholder="QS. Ar-Rum: 21"
      />
    </>
  );
}

export function CountdownForm() {
  return (
    <p className="text-sm text-muted-foreground">
      Tidak ada isian. Hitung mundur menuju tanggal dan jam acara pertama di section Acara.
    </p>
  );
}

export function GaleriForm() {
  return (
    <ContentImageListField
      name={n("galeri.data.foto")}
      label="Foto galeri (1–10)"
      required
      hint="Galeri wajib berisi minimal 1 foto saat undangan aktif."
    />
  );
}

export function VideoForm() {
  return (
    <TextField
      name={n("video.data.urlYoutube")}
      label="Link video YouTube"
      type="url"
      inputMode="url"
      required
      placeholder="https://youtu.be/…"
      hint="youtube.com/watch?v=…, youtu.be/…, atau youtube.com/shorts/…"
    />
  );
}

export function RsvpForm() {
  return (
    <TextareaField
      name={n("rsvp.data.teksPengantar")}
      label="Teks pengantar"
      maxLength={300}
      placeholder="Mohon konfirmasi kehadiran Anda melalui form berikut."
      hint="Batas waktu RSVP dan jumlah orang per RSVP diatur di tab Pengaturan."
    />
  );
}

/** docs/features/17-ucapan.md rule 1: only the intro; the wishes are managed in their own tab. */
export function UcapanForm() {
  return (
    <TextareaField
      name={n("ucapan.data.teksPengantar")}
      label="Teks pengantar"
      maxLength={300}
      placeholder={WISH_INTRO_EXAMPLE}
      hint="Ucapan dari tamu langsung tampil di undangan. Ucapan yang tidak pantas bisa disembunyikan atau dihapus dari daftar ucapan."
    />
  );
}

export function PenutupForm() {
  return (
    <>
      <TextareaField name={n("penutup.data.teks")} label="Kalimat penutup" maxLength={1000} rows={4} required />
      <TextField
        name={n("penutup.data.salamPenutup")}
        label="Salam penutup"
        maxLength={200}
        placeholder="Wassalamu'alaikum Warahmatullahi Wabarakatuh"
      />
      <TextareaField
        name={n("penutup.data.yangMengundang")}
        label="Yang mengundang"
        maxLength={300}
        rows={2}
        placeholder="Kami yang berbahagia, … beserta keluarga besar"
      />
    </>
  );
}
