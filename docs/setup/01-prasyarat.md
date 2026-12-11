# 1. Prasyarat

Dikerjakan sekali per mesin.

| Alat | Versi | Untuk |
|---|---|---|
| Node.js | **24** (lihat `.nvmrc` / `.node-version`) | menjalankan api, web, dan script |
| pnpm | sesuai `packageManager` di `package.json` (saat ini 12.10.1) | monorepo |
| Docker Desktop / Docker Engine | terbaru | PostgreSQL development, deploy |
| Git | terbaru | — |

## Node.js 24
Pakai pengelola versi agar versi Node mengikuti proyek:

```bash
fnm use            # fnm membaca .node-version
# atau: nvm use    (nvm-windows: nvm install 24 lalu nvm use 24)
node --version     # harus v24.x
```

`pnpm install` **menolak berjalan** di versi Node lain (`engines.node` = `^24`).

## pnpm
Cara paling mudah lewat Corepack (bawaan Node), sehingga versinya otomatis sama dengan `packageManager`:

```bash
corepack enable
pnpm --version
```

## Docker
Dipakai untuk PostgreSQL development ([02-database.md](02-database.md)) dan untuk deploy
([08-deploy-docker.md](08-deploy-docker.md)). PostgreSQL tidak perlu dipasang di host.

## Catatan Windows
- Perintah di dokumen ini ditulis untuk Git Bash. Di PowerShell, ganti `cp` dengan `Copy-Item`.
- `openssl` belum tentu ada. Untuk membuat string acak, pakai Node (lihat
  [03-konfigurasi-env.md](03-konfigurasi-env.md)).
