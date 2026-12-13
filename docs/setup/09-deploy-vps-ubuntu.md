# 9. Deploy ke VPS Ubuntu

Panduan memasang aplikasi dari nol di VPS **Ubuntu 24.04 LTS** (22.04 juga bisa) memakai Docker Compose, lalu
membukanya ke internet dengan **Cloudflare Tunnel** (disarankan) atau **ngrok**, termasuk URL notifikasi Midtrans.
Isi `docker-compose.yml` dan variabel `.env` dijelaskan di [08-deploy-docker.md](08-deploy-docker.md). Dokumen ini
berisi langkah di server.

```
Pengunjung / Midtrans ──HTTPS──▶ Cloudflare (atau ngrok) ══tunnel══▶ cloudflared di VPS
                                                                        │ http://127.0.0.1:3000
                                                                        ▼
                                                             container web (Next.js)
                                                                        │ /api/*, /uploads/*
                                                                        ▼
                                                             container api (Express) ──▶ container postgres
```

Dengan tunnel, VPS **tidak perlu membuka port 80/443** dan tidak perlu Nginx atau sertifikat SSL: HTTPS diurus
Cloudflare/ngrok. Semua request, termasuk webhook Midtrans, masuk ke container `web` di port 3000. Container `web`
lalu meneruskan `/api/*` ke `api`.

---

## 1. Spesifikasi minimum

### Profil beban aplikasi ini
- **Admin**: 1–5 orang. Bebannya kecil.
- **Pengunjung undangan** (tamu yang membuka link dari WhatsApp): beban utama. Satu kunjungan berarti 1 halaman yang
  dirender server (SSR), 1–2 panggilan API (RSVP, dsb.), dan sekitar 20–30 file statis (JS, CSS, font, gambar).
- **Puncak beban** terjadi beberapa menit setelah link undangan disebar ke grup WhatsApp, atau di hari acara.
- Dengan Cloudflare Tunnel, file statis (`/_next/static/*`) dan gambar `/uploads/*` (header cache 1 tahun)
  **di-cache Cloudflare**. Server hanya menerima sekitar 3–5 request per kunjungan. Tanpa CDN (ngrok/Nginx
  langsung), semua 20–30 request sampai ke server.

### Tabel ukuran VPS

Angka di bawah adalah **perkiraan** untuk aplikasi ini di belakang Cloudflare Tunnel. Asumsinya: satu undangan
disebar ke 300–500 tamu dan dibuka sekitar 1–2 kali per tamu. Ukur ulang dengan uji beban (§11) sebelum menjual
dalam jumlah besar.

| Paket | vCPU | RAM | Disk SSD | Undangan aktif bersamaan | Kunjungan undangan / hari | Pengunjung bersamaan (puncak) | Request ke server (puncak) |
|---|---|---|---|---|---|---|---|
| **Minimum** | 1 | 2 GB + swap 2 GB | 40 GB | ≤ 30 | ≤ 5.000 | ± 50 | ± 20 req/detik |
| **Disarankan** | 2 | 4 GB | 60–80 GB | ≤ 150 | ≤ 30.000 | ± 250 | ± 60 req/detik |
| **Besar** | 4 | 8 GB | 120–160 GB | ≤ 600 | ≤ 120.000 | ± 800 | ± 150 req/detik |

Catatan:
- **RAM adalah batas pertama.** Saat berjalan, `web`, `api`, dan `postgres` memakai sekitar 600 MB–1 GB. Yang paling
  berat adalah **build image** (`next build`), yang butuh 1,5–2 GB. Paket 2 GB **wajib memakai swap** (§3), atau
  build gagal dengan *killed / out of memory*.
- **CPU**: `web` dan `api` masing-masing satu proses Node.js, sehingga tiap proses hanya memakai ±1 core. Di paket
  4 vCPU, core tambahan dipakai PostgreSQL, kompres gambar (`sharp`), dan build. Kalau beban melewati paket Besar,
  langkah berikutnya adalah menambah replika `web`. Untuk itu `docker-compose.yml` perlu diubah, dan cara ini belum
  disiapkan.
- **Disk** paling banyak terisi oleh image dan cache build Docker (5–10 GB), backup (§10), lalu gambar unggahan
  (±5–20 MB per undangan). Database sendiri kecil, umumnya di bawah 1 GB.
- **Bandwidth**: tanpa CDN, satu kunjungan sekitar 1–3 MB. Contohnya 30.000 kunjungan/hari ≈ 30–90 GB/hari. Dengan
  Cloudflare, sebagian besar transfer ini ditanggung Cloudflare. Pilih VPS dengan kuota ≥ 1 TB/bulan.
- **Lokasi**: pilih data center Indonesia atau Singapura.

---

## 2. Persiapan

| Yang disiapkan | Untuk |
|---|---|
| VPS Ubuntu 24.04, akses SSH root | server |
| **Domain** yang DNS-nya dikelola Cloudflare (paket Free cukup) | Cloudflare Tunnel dengan alamat tetap |
| Akun Cloudflare | tunnel |
| *(alternatif)* akun ngrok | jika belum punya domain, lihat §7 |
| Akses ke repo GitHub `DanJul572/come` | mengambil kode |
| Kunci Midtrans (Sandbox atau Production) | pembayaran online, [06-midtrans-sandbox.md](06-midtrans-sandbox.md) |

Perintah di bawah dijalankan di VPS lewat SSH. Tanda `<...>` diganti sesuai nilai Anda.

---

## 3. Menyiapkan server

### 3.1 Update dan zona waktu

```bash
sudo apt update && sudo apt -y upgrade
sudo timedatectl set-timezone Asia/Jakarta
```

Zona waktu ini dipakai jadwal backup (cron). Aplikasi sendiri menghitung WIB di kode.

### 3.2 User khusus deploy (jangan bekerja sebagai root)

```bash
sudo adduser deploy
sudo usermod -aG sudo deploy
# salin kunci SSH root ke user baru, agar bisa login sebagai deploy
sudo rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy
```

Keluar, lalu login lagi sebagai `deploy` (`ssh deploy@<ip-vps>`). Semua langkah berikutnya memakai user ini.

Setelah login dengan kunci SSH berhasil, sebaiknya matikan login password dan login root. Di
`/etc/ssh/sshd_config` (cek juga file di `/etc/ssh/sshd_config.d/`, yang bisa menimpanya), set
`PasswordAuthentication no` dan `PermitRootLogin no`, lalu jalankan
`sudo systemctl restart ssh`.

### 3.3 Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw enable
sudo ufw status
```

Dengan tunnel, **cukup SSH** yang dibuka. Port 80/443 baru perlu dibuka jika memakai Nginx (§8).

> **Penting:** port yang dipublikasikan Docker **melewati UFW**. Karena itu di §5 port web diikat ke `127.0.0.1`,
> agar port 3000 tidak bisa diakses langsung dari internet.

### 3.4 Swap (wajib untuk RAM ≤ 4 GB)

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h      # baris Swap harus 2.0Gi
```

### 3.5 Docker Engine + Compose

```bash
sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker deploy
```

Logout lalu login lagi agar grup `docker` aktif, kemudian cek:

```bash
docker --version
docker compose version
```

Batasi ukuran log container. Tanpa batas ini, log bisa memenuhi disk dalam beberapa bulan:

```bash
sudo tee /etc/docker/daemon.json > /dev/null <<'JSON'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" }
}
JSON
sudo systemctl restart docker
```

Node.js dan pnpm **tidak perlu** dipasang di host: keduanya ada di dalam image.

---

## 4. Mengambil kode

Repo bersifat privat, jadi VPS butuh **deploy key** (kunci SSH khusus, hanya baca):

```bash
ssh-keygen -t ed25519 -C "deploy-come-vps" -f ~/.ssh/come_deploy -N ""
cat ~/.ssh/come_deploy.pub
```

Tempel isi `.pub` di GitHub: **repo → Settings → Deploy keys → Add deploy key**. Biarkan *Allow write access*
**tidak** dicentang. Lalu:

```bash
cat >> ~/.ssh/config <<'EOF'
Host github-come
  HostName github.com
  User git
  IdentityFile ~/.ssh/come_deploy
  IdentitiesOnly yes
EOF

sudo mkdir -p /opt/come && sudo chown deploy:deploy /opt/come
git clone github-come:DanJul572/come.git /opt/come
cd /opt/come
```

Folder `/opt/come` membuat nama project Compose menjadi `come`, sehingga nama volume-nya `come_pgdata` dan
`come_uploads`. Nama ini dipakai di bagian backup (§10).

---

## 5. Konfigurasi `.env`

```bash
cd /opt/come
cp .env.example .env
chmod 600 .env
openssl rand -base64 48     # jalankan 3x: untuk POSTGRES_PASSWORD, SESSION_SECRET, APP_KEY
nano .env
```

Isi minimal untuk produksi di belakang tunnel:

```dotenv
POSTGRES_PASSWORD=<acak-1>
SESSION_SECRET=<acak-2>
APP_KEY=<acak-3>                       # JANGAN diganti setelah ada undangan aktif

# Alamat publik PERSIS seperti di browser: https, tanpa garis miring di akhir, tanpa port.
APP_URL=https://undangan.example.com

# Hanya bisa diakses dari dalam VPS (cloudflared/ngrok). Docker melewati UFW,
# jadi jangan menulis "3000" saja: itu membuka port 3000 ke seluruh internet.
WEB_PORT=127.0.0.1:3000

# Diakses lewat HTTPS (tunnel), jadi cookie session wajib "secure".
COOKIE_SECURE=true

CONTACT_WHATSAPP=0812-3456-7890
CONTACT_EMAIL=halo@example.com

MIDTRANS_SERVER_KEY=<server-key>
MIDTRANS_CLIENT_KEY=<client-key>
MIDTRANS_IS_PRODUCTION=false           # true hanya dengan kunci Production
```

Hal yang perlu diperhatikan:
- **`APP_URL` harus sama persis** dengan alamat tunnel. API menolak request admin dan portal yang header `Origin`-nya
  berbeda. Jika alamat tunnel berubah (misalnya ngrok tanpa domain tetap), `APP_URL` juga harus diubah dan container
  di-restart.
- **`COOKIE_SECURE=true`** aman di belakang tunnel. Cloudflare dan ngrok mengirim `X-Forwarded-Proto: https`, Next.js
  meneruskannya ke API, dan API mempercayai satu proxy (`TRUST_PROXY=1`, sudah diatur di `docker-compose.yml`).
- `TRUST_PROXY` **tidak perlu diubah**. Next.js tidak menambah entri ke `X-Forwarded-For`, jadi API melihat IP
  pengunjung asli yang ditulis Cloudflare/ngrok. IP ini dipakai pembatas percobaan login, PIN portal, RSVP, dan
  pemesanan.
- Satu VPS sebaiknya untuk satu lingkungan saja. Kunci Sandbox dipakai di staging, kunci Production di produksi.

---

## 6. Build dan menjalankan aplikasi

```bash
cd /opt/come
docker compose up -d --build          # build pertama 5–15 menit tergantung CPU
docker compose ps                     # ketiga container harus "running"; api dan postgres "healthy"
docker compose logs -f api            # Ctrl+C untuk keluar
curl -s http://127.0.0.1:3000/api/health
```

Saat start, API menerapkan migrasi database, menyinkronkan kategori dan template, lalu memeriksa folder upload
(lihat [01-arsitektur.md](../01-arsitektur.md) §7).

Buat akun admin pertama. Password diketik tersembunyi:

```bash
docker compose exec api node dist/scripts/admin-create.js
```

Sampai di sini aplikasi berjalan, tapi baru bisa diakses dari dalam VPS. Langkah berikutnya: buka ke internet.

---

## 7. Membuka ke internet

| | Cloudflare Tunnel (named) | Cloudflare Quick Tunnel | ngrok |
|---|---|---|---|
| Alamat | **tetap**, domain sendiri | acak, berubah tiap start | acak, atau 1 domain tetap gratis `*.ngrok-free.app` |
| Cocok untuk | **produksi** | uji cepat beberapa menit | uji Sandbox, atau sementara belum punya domain |
| CDN / cache | ya | ya | tidak |
| Catatan | butuh domain di Cloudflare | tidak ada jaminan uptime | paket gratis menampilkan halaman peringatan ngrok ke pengunjung browser |

### 7A. Cloudflare Tunnel dengan domain sendiri (disarankan)

**1. Pasang `cloudflared`:**

```bash
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg > /dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' \
  | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install -y cloudflared
cloudflared --version
```

**2. Buat tunnel dari dashboard** (cara paling mudah: tanpa file konfigurasi, dan otomatis berjalan sebagai service):

1. Masuk ke **dash.cloudflare.com → Zero Trust** (Cloudflare One) **→ Networks → Tunnels → Create a tunnel**. Nama
   menu bisa sedikit berbeda.
2. Pilih tipe **Cloudflared**, beri nama misalnya `come-prod`.
3. Di langkah *Install connector*, pilih **Debian / 64-bit**, lalu salin perintah yang berisi token. Jalankan di VPS:

   ```bash
   sudo cloudflared service install <TOKEN-DARI-DASHBOARD>
   ```

   Token ini rahasia: siapa pun yang memegangnya bisa menjalankan tunnel Anda.
4. Di langkah *Public Hostname* (atau *Routes → Published application*), isi:
   - **Subdomain**: `undangan` (atau kosong untuk domain utama), **Domain**: `example.com`
   - **Service**: `HTTP` → `localhost:3000`
5. Simpan. Cloudflare membuat record DNS-nya otomatis.

Cek service dan alamatnya:

```bash
sudo systemctl status cloudflared      # active (running)
curl -s https://undangan.example.com/api/health
```

Lalu buka `https://undangan.example.com/admin` di browser.

**Alternatif lewat CLI** (jika ingin konfigurasi disimpan di file):

```bash
cloudflared tunnel login                              # buka link yang muncul, pilih domain
cloudflared tunnel create come-prod                   # mencetak <TUNNEL-ID> dan membuat file kredensial
cloudflared tunnel route dns come-prod undangan.example.com
sudo mkdir -p /etc/cloudflared
sudo cp ~/.cloudflared/<TUNNEL-ID>.json /etc/cloudflared/
sudo tee /etc/cloudflared/config.yml > /dev/null <<'YAML'
tunnel: <TUNNEL-ID>
credentials-file: /etc/cloudflared/<TUNNEL-ID>.json
ingress:
  - hostname: undangan.example.com
    service: http://localhost:3000
  - service: http_status:404
YAML
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

**3. Pengaturan Cloudflare yang wajib dicek** (di dashboard domain):
- **Security → Bots → Bot Fight Mode: OFF.** Fitur ini bisa memberi *challenge* ke request server-ke-server, sehingga
  webhook Midtrans gagal. Di paket Free, fitur ini tidak bisa dikecualikan per path.
- **Security level** jangan diset *I'm Under Attack*.
- **SSL/TLS → Edge Certificates → Always Use HTTPS: ON.**
- Batas upload Cloudflare Free 100 MB per request, jauh di atas batas aplikasi (5 MB), jadi tidak perlu diubah.

### 7B. Cloudflare Quick Tunnel (uji sementara)

Tanpa akun dan tanpa domain, tapi alamatnya acak dan berubah setiap dijalankan:

```bash
cloudflared tunnel --url http://localhost:3000
# → https://<kata-acak>.trycloudflare.com
```

Isi `APP_URL` dengan alamat itu, lalu `docker compose up -d` agar `api` dan `web` membaca ulang `.env`. Jangan
dipakai untuk produksi.

### 7C. ngrok

**1. Pasang dan login:**

```bash
curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc > /dev/null
echo "deb https://ngrok-agent.s3.amazonaws.com bookworm main" | sudo tee /etc/apt/sources.list.d/ngrok.list
sudo apt update && sudo apt install -y ngrok
ngrok config add-authtoken <AUTHTOKEN>          # dari dashboard.ngrok.com → Your Authtoken
```

**2. Ambil domain tetap.** Di **dashboard.ngrok.com → Domains**, klaim satu domain gratis, misalnya
`nama-anda.ngrok-free.app`. Isi `APP_URL=https://nama-anda.ngrok-free.app` di `.env`, lalu `docker compose up -d`.

**3. Coba jalankan:**

```bash
ngrok http --url=https://nama-anda.ngrok-free.app 3000
# versi ngrok lama: ngrok http --domain=nama-anda.ngrok-free.app 3000
```

**4. Jadikan service** agar tetap jalan setelah logout dan reboot:

```bash
sudo tee /etc/systemd/system/ngrok-come.service > /dev/null <<'UNIT'
[Unit]
Description=ngrok tunnel untuk Come
After=network-online.target docker.service
Wants=network-online.target

[Service]
User=deploy
ExecStart=/usr/bin/ngrok http --url=https://nama-anda.ngrok-free.app 3000 --log=stdout
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now ngrok-come
journalctl -u ngrok-come -f
```

Batasan ngrok gratis:
- Pengunjung yang membuka lewat browser melihat **halaman peringatan ngrok** dulu. Ini tidak cocok untuk undangan yang
  dibagikan ke tamu.
- Ada batas kuota bandwidth dan request per bulan, dan tidak ada cache CDN.
- Webhook Midtrans **tidak terganggu** halaman peringatan, karena halaman itu hanya muncul untuk browser.

Gunakan ngrok untuk staging atau uji Sandbox. Untuk produksi, pakai §7A atau paket ngrok berbayar dengan domain
sendiri.

---

## 8. (Opsional) Tanpa tunnel: Nginx + Let's Encrypt

Jika VPS punya IP publik dan Anda lebih memilih menerima request langsung:

```bash
sudo apt install -y nginx certbot python3-certbot-nginx
sudo ufw allow 'Nginx Full'
sudo tee /etc/nginx/sites-available/come > /dev/null <<'NGINX'
server {
    listen 80;
    server_name undangan.example.com;
    client_max_body_size 6m;              # upload maksimal 5 MB + data form

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX
sudo ln -s /etc/nginx/sites-available/come /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d undangan.example.com
```

- Record DNS `A` mengarah ke IP VPS. Jika DNS di Cloudflare, pakai **DNS only** (awan abu-abu). Dengan awan oranye,
  Nginx melihat IP Cloudflare, bukan IP pengunjung, sehingga butuh pengaturan `real_ip` tambahan.
- Nilai `.env` sama dengan §5 (`WEB_PORT=127.0.0.1:3000`, `COOKIE_SECURE=true`).
- Penyajian `/uploads` langsung oleh Nginx dan `limit_req` untuk halaman undangan belum dibuat. Lihat
  [01-arsitektur.md](../01-arsitektur.md) §6.

---

## 9. Midtrans: URL notifikasi

Semua jalur di atas berakhir di container `web` port 3000, yang meneruskan `/api/*` ke API. Jadi URL notifikasinya
selalu:

```
https://<alamat-publik>/api/public/payments/midtrans/notification
```

1. Masuk **dashboard.midtrans.com**. Pilih lingkungan yang **sesuai kunci di `.env`**: Sandbox untuk
   `MIDTRANS_IS_PRODUCTION=false`, Production untuk `true`. Pengaturan keduanya terpisah.
2. Buka **Settings → Configuration** (atau *Payment → Notification URL*), lalu isi **Payment Notification URL** dengan
   URL di atas.
3. *Finish / Unfinish / Error Redirect URL* boleh kosong. Aplikasi memakai popup Snap dan pembeli tetap di halaman
   pesanan.
4. Simpan.

**Cek URL bisa dijangkau** dari luar VPS, misalnya dari laptop:

```bash
curl -i -X POST https://<alamat-publik>/api/public/payments/midtrans/notification \
  -H 'Content-Type: application/json' -d '{}'
```

| Hasil | Arti |
|---|---|
| `403` JSON *"Tanda tangan notifikasi tidak valid"* | **Benar.** Request sampai ke API, dan API menolak karena tanda tangan palsu |
| `404` JSON | Kunci Midtrans belum terisi di `.env`, sehingga pembayaran online mati |
| HTML Cloudflare (*Just a moment…*) | Bot Fight Mode atau challenge masih aktif (§7A langkah 3) |
| `502` / `1033` | `cloudflared`/`ngrok` jalan, tapi container `web` mati. Cek `docker compose ps` |

Tombol uji notifikasi di dashboard Midtrans juga aman. Pesanan yang tidak dikenal hanya diterima lalu diabaikan.

Lanjutkan dengan skenario uji bayar di [06-midtrans-sandbox.md](06-midtrans-sandbox.md) §4, memakai
`https://<alamat-publik>/pesan/<template>`.

**Pindah ke Production**: isi kunci Production dan set `MIDTRANS_IS_PRODUCTION=true` di `.env`, lalu jalankan
`docker compose up -d`. Setelah itu isi Notification URL di dashboard **Production**. Syarat verifikasi usaha
dijelaskan di [06-midtrans-sandbox.md](06-midtrans-sandbox.md) §5.

---

## 10. Backup otomatis

Yang harus di-backup: **database** (volume `come_pgdata`) dan **gambar unggahan** (volume `come_uploads`). Pastikan
nama volume-nya dengan `docker volume ls`.

```bash
sudo mkdir -p /var/backups/come && sudo chown deploy:deploy /var/backups/come
tee ~/come-backup.sh > /dev/null <<'SH'
#!/usr/bin/env bash
set -euo pipefail
cd /opt/come
DEST=/var/backups/come
STAMP=$(date +%Y%m%d-%H%M)

# Database: format custom pg_dump (terkompresi, dipulihkan dengan pg_restore).
docker compose exec -T postgres pg_dump -U come -d come -Fc > "$DEST/db-$STAMP.dump"

# Gambar unggahan.
docker run --rm -v come_uploads:/data:ro -v "$DEST":/backup alpine \
  tar czf "/backup/uploads-$STAMP.tar.gz" -C /data .

# Database disimpan 14 hari, arsip gambar 3 hari (ukurannya besar).
find "$DEST" -name 'db-*.dump' -mtime +14 -delete
find "$DEST" -name 'uploads-*.tar.gz' -mtime +3 -delete
SH
sudo mv ~/come-backup.sh /usr/local/bin/come-backup
sudo chmod +x /usr/local/bin/come-backup
come-backup && ls -lh /var/backups/come          # uji sekali
```

Jadwalkan setiap hari pukul 02.00 WIB:

```bash
( crontab -l 2>/dev/null; echo '0 2 * * * /usr/local/bin/come-backup >> /var/log/come-backup.log 2>&1' ) | crontab -
sudo touch /var/log/come-backup.log && sudo chown deploy:deploy /var/log/come-backup.log
```

Backup yang hanya ada di VPS ikut hilang jika VPS rusak. Salin juga ke tempat lain secara rutin, misalnya
snapshot dari provider VPS, `rclone` ke Google Drive/S3, atau `scp` ke komputer lain.

**Memulihkan** (menimpa data yang ada):

```bash
cd /opt/come
docker compose stop web api
docker compose exec -T postgres pg_restore -U come -d come --clean --if-exists < /var/backups/come/db-<STAMP>.dump
docker run --rm -v come_uploads:/data -v /var/backups/come:/backup alpine \
  sh -c 'rm -rf /data/* && tar xzf /backup/uploads-<STAMP>.tar.gz -C /data && chown -R 1000:1000 /data'
docker compose up -d
```

`1000:1000` adalah user `node` di dalam image, yang harus bisa menulis ke folder upload.

---

## 11. Operasional

### Update aplikasi

```bash
cd /opt/come
git pull
docker compose up -d --build        # migrasi baru diterapkan otomatis saat api start
docker image prune -f               # buang image lama
```

Saat image dibangun ulang, situs mati sekitar 10–30 detik ketika container diganti. Lakukan di jam sepi. Bandingkan
juga `.env.example` dengan `.env` setelah `git pull`. Variabel baru dicatat di
[`../riwayat-commit.md`](../riwayat-commit.md).

### Perintah sehari-hari

| Keperluan | Perintah |
|---|---|
| Status container | `docker compose ps` |
| Log API / web | `docker compose logs -f --tail=200 api` / `… web` |
| Restart setelah mengubah `.env` | `docker compose up -d` |
| Pemakaian CPU/RAM | `docker stats` |
| Status tunnel | `sudo systemctl status cloudflared` atau `… ngrok-come` |
| Admin baru | `docker compose exec api node dist/scripts/admin-create.js` |
| Nonaktifkan admin | `docker compose exec api node dist/scripts/admin-deactivate.js --email <email>` |
| Bersihkan media yatim sekarang | `docker compose exec api node dist/scripts/media-cleanup.js` |
| Sisa disk | `df -h` dan `docker system df` |
| Bersihkan cache build | `docker builder prune -f` |

### Uji beban (sebelum menjual dalam jumlah besar)

Dari komputer **lain** (bukan VPS), jalankan ke halaman demo:

```bash
npx autocannon -c 50 -d 30 https://<alamat-publik>/demo/<slug-template>
```

Perhatikan *Req/Sec* dan *Latency p99*. Jika p99 di bawah 1 detik, VPS sanggup melayani jumlah pengunjung bersamaan
itu. Pantau `docker stats` di VPS selama tes. Jika RAM mendekati penuh atau CPU terus 100%, naikkan paket sesuai
tabel di §1.

### Ringkasan checklist

- [ ] VPS sesuai paket di §1, ada swap jika RAM ≤ 4 GB
- [ ] Docker terpasang, log container dibatasi
- [ ] `.env`: `APP_URL` = alamat publik persis, `WEB_PORT=127.0.0.1:3000`, `COOKIE_SECURE=true`
- [ ] `docker compose ps`: semua container *running/healthy*, admin pertama sudah dibuat
- [ ] Tunnel berjalan sebagai service, `https://<alamat>/api/health` menjawab
- [ ] Bot Fight Mode Cloudflare OFF
- [ ] Notification URL Midtrans terisi di lingkungan yang benar, dan `curl` di §9 menghasilkan 403
- [ ] Backup harian berjalan, dan salinannya disimpan di luar VPS
