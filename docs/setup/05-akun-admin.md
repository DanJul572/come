# 5. Akun Admin

Akun admin hanya dibuat developer lewat script, tidak ada halaman pendaftaran.

## Membuat admin

```bash
pnpm --filter @come/api admin:create
pnpm --filter @come/api admin:create --name "Budi" --email budi@example.com
```

Password diketik tersembunyi (minimal 8 karakter) dan **tidak pernah** diberikan lewat flag, karena flag tersimpan di
riwayat shell. Untuk otomatisasi (misalnya deploy pertama), password dibaca dari env `ADMIN_PASSWORD`.

Di Docker: `docker compose exec api node dist/scripts/admin-create.js`.

Lalu masuk di http://localhost:3000/admin.

## Menonaktifkan admin

```bash
pnpm --filter @come/api admin:deactivate --email budi@example.com
pnpm --filter @come/api admin:deactivate --email budi@example.com --yes   # tanpa konfirmasi
```

Akun dinonaktifkan (tidak dihapus) dan keluar dari semua perangkat, agar catatan lama yang menunjuk admin itu tetap
valid.
