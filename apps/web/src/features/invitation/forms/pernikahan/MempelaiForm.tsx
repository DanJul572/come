"use client";

import { FieldGroup, FieldRow, TextField } from "../../components/editor/fields";
import { ImageFieldPlaceholder } from "../../components/editor/ImageFieldPlaceholder";
import { n } from "./path";

export function MempelaiForm() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PersonFields side="pria" title="Mempelai pria" childHint="Putra pertama dari" />
      <PersonFields side="wanita" title="Mempelai wanita" childHint="Putri kedua dari" />
    </div>
  );
}

function PersonFields({ side, title, childHint }: { side: "pria" | "wanita"; title: string; childHint: string }) {
  return (
    <FieldGroup title={title}>
      <TextField name={n(`mempelai.data.${side}.namaLengkap`)} label="Nama lengkap" maxLength={100} required hint="Boleh dengan gelar." />
      <TextField
        name={n(`mempelai.data.${side}.namaPanggilan`)}
        label="Nama panggilan"
        maxLength={30}
        required
        hint="Tampil di cover dan menjadi judul undangan."
      />
      <ImageFieldPlaceholder name={n(`mempelai.data.${side}.foto`)} label="Foto" />
      <TextField name={n(`mempelai.data.${side}.keteranganAnak`)} label="Keterangan anak" maxLength={100} placeholder={childHint} />
      <FieldRow>
        <TextField name={n(`mempelai.data.${side}.namaAyah`)} label="Nama ayah" maxLength={100} />
        <TextField name={n(`mempelai.data.${side}.namaIbu`)} label="Nama ibu" maxLength={100} />
      </FieldRow>
      <TextField
        name={n(`mempelai.data.${side}.instagram`)}
        label="Instagram"
        maxLength={30}
        placeholder="username"
        hint="Username saja, tanpa @."
      />
    </FieldGroup>
  );
}
