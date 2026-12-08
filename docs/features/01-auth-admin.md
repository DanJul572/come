# Fitur 01 — Autentikasi Admin

> Status: Draf v1 · 7 Desember 2026

## 1. Tujuan
Membatasi dashboard `/admin` hanya untuk admin yang terdaftar. Akun admin hanya dibuat oleh developer, dan admin hanya bisa mengubah password sendiri.

## 2. Ruang Lingkup
**Termasuk:** login, logout, cek sesi, ganti password sendiri, skrip CLI untuk developer (tambah & nonaktifkan admin).
**Tidak termasuk:** pendaftaran mandiri, lupa password lewat email, peran/hak akses berbeda, kelola admin dari dashboard.

## 3. User Story
- Sebagai **admin**, saya ingin login dengan email dan password agar bisa mengelola undangan.
- Sebagai **admin**, saya ingin mengganti password sendiri agar akun saya tetap aman.
- Sebagai **developer**, saya ingin menambah atau menonaktifkan admin lewat skrip agar akses dashboard tetap terkendali.

## 4. Alur

### 4.1 Login
```
Admin buka /admin/* ──▶ belum login? ──▶ redirect /admin/login?next=<url>
Isi email + password ──▶ POST /api/auth/login
   ├─ benar & aktif  ──▶ buat session, simpan last_login_at ──▶ redirect ke `next` atau /admin
   └─ salah/nonaktif ──▶ pesan "Email atau password salah"
```

### 4.2 Ganti Password
```
/admin/akun ──▶ isi password lama, password baru, konfirmasi
           ──▶ PUT /api/auth/password
           ──▶ sukses: semua session lain milik admin ini dihapus, session saat ini tetap
```

### 4.3 Developer menambah admin
```bash
pnpm --filter api admin:create      # menanyakan nama, email, password → disimpan sebagai hash
pnpm --filter api admin:deactivate  # menanyakan email → is_active = false, hapus semua session-nya
```
Developer **tidak** mengisi password langsung di database karena password harus disimpan dalam bentuk hash bcrypt.

## 5. Aturan Bisnis
1. Email tidak peka huruf besar/kecil, disimpan dalam huruf kecil.
2. Password minimal 8 karakter.
3. Pesan gagal login selalu sama ("Email atau password salah"), tidak membedakan email tidak terdaftar, password salah, atau akun nonaktif.
4. Rate limit login: maksimal 5 percobaan gagal per kombinasi IP + email dalam 15 menit. Percobaan berikutnya ditolak dengan `RATE_LIMITED`.
5. Session berlaku 7 hari dan diperpanjang setiap ada aktivitas.
6. Admin yang dinonaktifkan langsung keluar dari semua session.
7. Semua admin punya hak akses yang sama.

## 6. Struktur Data
Tabel `admins` dan `sessions`. Lihat [02-model-data.md](../02-model-data.md#21-admins).

## 7. API

| Method | Endpoint | Body | Respons |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `{ data: { id, name, email } }` + cookie session |
| POST | `/api/auth/logout` | – | 204 |
| GET | `/api/auth/me` | – | `{ data: { id, name, email } }` atau 401 |
| PUT | `/api/auth/password` | `{ currentPassword, newPassword }` | 204 |

Middleware `requireAdmin` dipasang di semua route `/api/admin/*`. Middleware ini mengecek session dan memastikan admin masih aktif.

## 8. Halaman / UI
- **`/admin/login`**: form email + password, tombol "Masuk", pesan error.
- **`/admin/akun`**: informasi nama & email (hanya baca), form ganti password.
- **Layout admin**: nama admin di pojok kanan atas, menu "Akun" dan "Keluar".

## 9. Struktur Kode
```
apps/api/src/features/auth/
├── auth.routes.ts  auth.controller.ts  auth.service.ts  auth.repository.ts
├── auth.schema.ts  auth.middleware.ts (requireAdmin)  auth.rateLimit.ts
├── auth.types.ts  auth.test.ts  index.ts
apps/api/src/scripts/admin-create.ts, admin-deactivate.ts

apps/web/src/features/auth/
├── api/          login(), logout(), getMe(), changePassword()
├── queries/      useMe(), useLogin(), useLogout(), useChangePassword()
├── components/   LoginScreen, LoginForm, AdminGuard, LogoutButton,
│                 AccountSettings, ChangePasswordForm
│                 (header & sidebar admin: features/dashboard, lihat 13-dashboard-admin.md)
├── schemas/      loginFormSchema, changePasswordFormSchema
├── lib/          redirect.ts (validasi ?next=)
└── index.ts
```

Gambaran implementasi: commit `b623970` di [`docs/riwayat-commit.md`](../riwayat-commit.md).

## 10. Kriteria Penerimaan
- [ ] Admin aktif dapat login dan diarahkan ke dashboard.
- [ ] Membuka `/admin/*` tanpa login diarahkan ke `/admin/login`, lalu kembali ke halaman semula setelah login.
- [ ] Email/password salah atau akun nonaktif menampilkan pesan yang sama.
- [ ] Percobaan login gagal ke-6 dalam 15 menit ditolak.
- [ ] Ganti password gagal jika password lama salah atau password baru kurang dari 8 karakter.
- [ ] Setelah ganti password, session di perangkat lain tidak berlaku lagi.
- [ ] `admin:create` membuat admin dengan password ter-hash; `admin:deactivate` mengeluarkan admin dari semua session.
- [ ] Logout menghapus session.

## 11. Pertanyaan Terbuka
- Tidak ada.
