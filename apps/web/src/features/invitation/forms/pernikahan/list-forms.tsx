"use client";

import { ACCOUNT_TYPES, STREAMING_PLATFORMS, TIME_ZONES, type AccountType, type StreamingPlatform } from "@come/shared";
import { useFormContext, useWatch } from "react-hook-form";
import { FieldGroup, FieldRow, SelectField, TextField, TextareaField } from "../../components/editor/fields";
import { ContentImageField } from "../../components/editor/image-fields";
import { RepeatableItems } from "../../components/editor/RepeatableItems";
import { Switch } from "@/shared/ui/switch";
import { n } from "./path";

/**
 * Forms of the Pernikahan sections with repeatable items (rule 10). The limits match
 * the `list(…, { min, max })` of each section in @come/shared.
 */

const TIME_ZONE_OPTIONS = TIME_ZONES.map((zone) => ({ value: zone, label: zone }));

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = { BANK: "Bank", EWALLET: "E-wallet" };
const ACCOUNT_TYPE_OPTIONS = ACCOUNT_TYPES.map((type) => ({ value: type, label: ACCOUNT_TYPE_LABELS[type] }));

const PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram",
  ZOOM: "Zoom",
  LAINNYA: "Lainnya",
};
const PLATFORM_OPTIONS = STREAMING_PLATFORMS.map((platform) => ({ value: platform, label: PLATFORM_LABELS[platform] }));

export function AcaraForm() {
  return (
    <RepeatableItems
      name={n("acara.data.items")}
      noun="Acara"
      min={1}
      max={5}
      titleField="namaAcara"
      createItem={() => ({
        namaAcara: "",
        tanggal: "",
        jamMulai: "",
        jamSelesai: "",
        zonaWaktu: "WIB",
        namaTempat: "",
        alamat: "",
        linkMaps: "",
      })}
      renderItem={(index) => (
        <>
          <TextField
            name={n(`acara.data.items.${index}.namaAcara`)}
            label="Nama acara"
            maxLength={50}
            required
            placeholder="Akad Nikah"
          />
          <FieldRow columns={3}>
            <TextField name={n(`acara.data.items.${index}.tanggal`)} label="Tanggal" type="date" required />
            <TextField name={n(`acara.data.items.${index}.jamMulai`)} label="Jam mulai" type="time" required />
            <TextField
              name={n(`acara.data.items.${index}.jamSelesai`)}
              label="Jam selesai"
              type="time"
              hint="Boleh dikosongkan."
            />
          </FieldRow>
          <FieldRow>
            <SelectField name={n(`acara.data.items.${index}.zonaWaktu`)} label="Zona waktu" options={TIME_ZONE_OPTIONS} />
            <TextField name={n(`acara.data.items.${index}.namaTempat`)} label="Nama tempat" maxLength={100} required />
          </FieldRow>
          <TextareaField name={n(`acara.data.items.${index}.alamat`)} label="Alamat" maxLength={300} rows={2} required />
          <TextField
            name={n(`acara.data.items.${index}.linkMaps`)}
            label="Link Google Maps"
            type="url"
            inputMode="url"
            placeholder="https://maps.app.goo.gl/…"
          />
        </>
      )}
    />
  );
}

export function LoveStoryForm() {
  return (
    <RepeatableItems
      name={n("love_story.data.items")}
      noun="Cerita"
      min={1}
      max={10}
      titleField="judul"
      createItem={() => ({ judul: "", waktu: "", cerita: "", foto: null })}
      renderItem={(index) => (
        <>
          <FieldRow>
            <TextField
              name={n(`love_story.data.items.${index}.judul`)}
              label="Judul"
              maxLength={50}
              required
              placeholder="Pertama Bertemu"
            />
            <TextField
              name={n(`love_story.data.items.${index}.waktu`)}
              label="Waktu"
              maxLength={30}
              placeholder="Maret 2020"
            />
          </FieldRow>
          <TextareaField name={n(`love_story.data.items.${index}.cerita`)} label="Cerita" maxLength={1000} required />
          <ContentImageField name={n(`love_story.data.items.${index}.foto`)} label="Foto" />
        </>
      )}
    />
  );
}

export function LiveStreamingForm() {
  return (
    <RepeatableItems
      name={n("live_streaming.data.items")}
      noun="Link"
      min={1}
      max={3}
      createItem={() => ({ platform: "YOUTUBE", url: "", keterangan: "" })}
      renderItem={(index) => (
        <>
          <FieldRow>
            <SelectField name={n(`live_streaming.data.items.${index}.platform`)} label="Platform" options={PLATFORM_OPTIONS} />
            <TextField
              name={n(`live_streaming.data.items.${index}.url`)}
              label="Link"
              type="url"
              inputMode="url"
              required
              placeholder="https://…"
            />
          </FieldRow>
          <TextField
            name={n(`live_streaming.data.items.${index}.keterangan`)}
            label="Keterangan"
            maxLength={100}
            placeholder="Siaran akad nikah"
          />
        </>
      )}
    />
  );
}

export function AmplopForm() {
  return (
    <>
      <TextareaField name={n("amplop.data.teksPengantar")} label="Teks pengantar" maxLength={300} rows={2} />
      <p className="text-sm text-muted-foreground">
        Isi minimal satu: rekening/e-wallet, QRIS, atau alamat kirim kado.
      </p>
      <FieldGroup title="Rekening / e-wallet">
        <RepeatableItems
          name={n("amplop.data.rekening")}
          noun="Rekening"
          min={0}
          max={5}
          titleField="namaBank"
          createItem={() => ({ jenis: "BANK", namaBank: "", nomor: "", atasNama: "" })}
          renderItem={(index) => (
            <>
              <FieldRow>
                <SelectField name={n(`amplop.data.rekening.${index}.jenis`)} label="Jenis" options={ACCOUNT_TYPE_OPTIONS} />
                <TextField
                  name={n(`amplop.data.rekening.${index}.namaBank`)}
                  label="Nama bank / e-wallet"
                  maxLength={30}
                  required
                  placeholder="BCA, DANA, …"
                />
              </FieldRow>
              <FieldRow>
                <TextField
                  name={n(`amplop.data.rekening.${index}.nomor`)}
                  label="Nomor rekening / HP"
                  maxLength={30}
                  required
                  inputMode="tel"
                />
                <TextField name={n(`amplop.data.rekening.${index}.atasNama`)} label="Atas nama" maxLength={100} required />
              </FieldRow>
            </>
          )}
        />
      </FieldGroup>
      <ContentImageField name={n("amplop.data.qris")} label="QRIS" hint="Gambar kode QRIS yang bisa dipindai tamu." />
      <GiftAddressFields />
    </>
  );
}

const EMPTY_GIFT_ADDRESS = { penerima: "", alamat: "", telepon: "" };

/** alamatKado is null when not offered; the switch creates or removes it. */
function GiftAddressFields() {
  const { control, setValue } = useFormContext();
  const name = n("amplop.data.alamatKado");
  const address: unknown = useWatch({ control, name });
  const offered = address !== null && address !== undefined;

  return (
    <FieldGroup title="Alamat kirim kado">
      <label className="flex items-center gap-3 text-sm">
        <Switch
          checked={offered}
          onCheckedChange={(checked) =>
            setValue(name, checked ? { ...EMPTY_GIFT_ADDRESS } : null, { shouldDirty: true })
          }
          aria-label="Terima kiriman kado ke alamat"
        />
        Terima kiriman kado ke alamat
      </label>
      {offered ? (
        <>
          <FieldRow>
            <TextField name={n("amplop.data.alamatKado.penerima")} label="Nama penerima" maxLength={100} required />
            <TextField
              name={n("amplop.data.alamatKado.telepon")}
              label="Telepon"
              maxLength={20}
              inputMode="tel"
              placeholder="0812-3456-7890"
            />
          </FieldRow>
          <TextareaField name={n("amplop.data.alamatKado.alamat")} label="Alamat" maxLength={300} rows={2} required />
        </>
      ) : null}
    </FieldGroup>
  );
}
