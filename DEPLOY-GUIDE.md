# 🚀 Panduan Deploy: GitHub → Vercel → Supabase
**Versi 3 — Next.js (App Router) + PostgreSQL + Supabase Cloud Sync**

Panduan lengkap untuk push undangan ini ke GitHub, deploy otomatis di Vercel,
dan menghubungkan database PostgreSQL dengan Supabase.

---

## 📋 BAGIAN 1: Push ke GitHub

```bash
cd folder-project
git init
git add .
git commit -m "🎉 Undangan Digital Ica & Iwan (Next.js + Supabase)"
git branch -M main
git remote add origin https://github.com/USERNAME/undangan-ica-dan-iwan.git
git push -u origin main
```

> Bila diminta login: pakai Personal Access Token (github.com/settings/tokens,
> centang scope `repo`) atau `gh auth login`.

---

## 📋 BAGIAN 2: Deploy ke Vercel

1. Buka **https://vercel.com** → **Add New Project** → pilih repository.
2. Framework Preset: **Next.js** (otomatis terdeteksi).
3. Tambah Environment Variables (opsional, lihat BAGIAN 4):
   - `DATABASE_URL` ← wajib (PostgreSQL connection string)
   - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_BUCKET` (opsional)
   - `ADMIN_PIN` (opsional, default `140626`)
4. Klik **Deploy** → dapat URL `undangan-ica-dan-iwan.vercel.app`.
5. Setiap `git push` → Vercel otomatis rebuild.

### Database PostgreSQL
- Bisa pakai **Vercel Postgres / Neon / Supabase Database**.
- Isi `DATABASE_URL` di Environment Variables Vercel.
- Setelah deploy pertama, jalankan sekali:
  ```bash
  DATABASE_URL="postgres://…" npx drizzle-kit push
  ```
  atau buka admin panel → semua tabel dibuat dari `src/db/schema.ts`.

---

## 📋 BAGIAN 3: Setup Supabase Cloud Sync

### Step 1 — Buat project
1. **https://app.supabase.com** → New Project (region Southeast Asia / Singapore).
2. **Project Settings → API** → salin **Project URL** dan **anon public key**.

### Step 2 — Buat bucket
1. Sidebar → **Storage** → New bucket.
2. Nama: `invite` (huruf kecil, persis).
3. ✅ Aktifkan **Public bucket**.

### Step 3 — Tambah 4 policy RLS (wajib)
**SQL Editor → New query** → paste → Run:

```sql
CREATE POLICY "allow_read"   ON storage.objects FOR SELECT TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_insert" ON storage.objects FOR INSERT TO anon WITH CHECK (bucket_id = 'invite');
CREATE POLICY "allow_update" ON storage.objects FOR UPDATE TO anon USING (bucket_id = 'invite');
CREATE POLICY "allow_delete" ON storage.objects FOR DELETE TO anon USING (bucket_id = 'invite');
```

### Step 4 — Hubungkan
1. Buka `https://YOUR-DOMAIN/admin` → masukkan PIN (`140626`).
2. Tab **Cloud Sync** → isi Project URL, Bucket `invite`, Anon Public Key.
3. **Simpan Config** → **Uji Koneksi** (harus ✓) → **Push ke Cloud**.

### File yang disimpan di bucket
| Path | Isi |
|------|-----|
| `site/settings.json` | Konfigurasi admin (toggle, data pasangan, dress code, gifts) |
| `site/guests.json` | Daftar tamu + override visibilitas acara |
| `site/wishes.json` | Ucapan / RSVP |
| `site/snapshot.json` | Gabungan ketiganya (dipakai tombol **Pull**) |
| `site/cloud.json` | URL + bucket + anonKey (publik, agar tamu bisa push) |
| `site/ping.txt` | Uji koneksi |

### Cara kerja sinkronisasi (Vercel ↔ Supabase)
```
Admin ubah data ──PUT──▶ PostgreSQL (sumber kebenaran, Vercel)
                              │
                              ├──fire & forget──▶ Supabase Storage (mirror)
RSVP tamu ──POST──▶ PostgreSQL ──mirror──▶ Supabase Storage
Admin "Pull" ◀── tarik snapshot.json ── Supabase Storage ──▶ PostgreSQL
```
- **PostgreSQL = source of truth.** Supabase = mirror agar data tetap ada
  saat pindah hosting / untuk dibaca dari mana pun.
- RSVP memakai `clientRef` (UUID unik per kirim) sehingga **tidak pernah dobel**
  walau request diulang atau data di-pull.
- Bila storage ditolak (403), sistem otomatis **fallback ke PostgREST**.
- Config lama tidak menimpa config baru (dijaga field `updatedAt`).

### Env Vercel sebagai alternatif
Bila tidak ingin isi form, set di Vercel → Settings → Environment Variables:
```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJ…
SUPABASE_BUCKET=invite
```
Prioritas: **settings admin → environment variable**.

---

## 📋 BAGIAN 4: Kirim Undangan ke Tamu

1. Admin → **Daftar Tamu** → tambah nama & no. WhatsApp (atau paste banyak).
2. Klik **Kirim WA** → WhatsApp terbuka dengan pesan + link personal.
3. Format link tamu:
   ```
   https://YOUR-DOMAIN/?gid=<id>&to=Nama+Tamu&ea=1&er=1
   ```
   - `to` = nama yang tampil di kartu “Kepada Yth.”
   - `ea` / `er` = tampilkan akad / resepsi (bisa di-override per tamu)
   - `gid` = id tamu di database (sumber kebenaran nama & override)

---

## 📋 BAGIAN 5: Update Rutin

```bash
# ubah KODE
git add . && git commit -m "✏️ update" && git push   # Vercel auto deploy

# ubah DATA (tanpa push kode)
# cukup buka /admin di browser → edit → tersimpan ke PostgreSQL + Supabase
```

---

## 🔧 Troubleshooting

| Masalah | Solusi |
|---------|--------|
| `DATABASE_URL is required` | Set env di Vercel, lalu redeploy |
| Supabase 403 saat push | Jalankan 4 policy RLS (Bagian 3 Step 3) |
| Bucket not found | Nama bucket persis `invite` + Public |
| Pull tidak mengubah apa pun | Belum pernah Push, atau `snapshot.json` belum ada |
| Ucapan dobel | Sudah dijaga `clientRef` — cek tab Ucapan, hapus manual |
| PIN admin salah | Default `140626`, bisa diubah di tab Pengaturan Acara |
| Tabel belum ada | `npx drizzle-kit push` dengan `DATABASE_URL` yang benar |

---

## 📁 Struktur File Penting

```
├── src/
│   ├── app/
│   │   ├── page.tsx               ← render undangan (server)
│   │   ├── admin/page.tsx         ← panel admin
│   │   └── api/
│   │       ├── settings/route.ts  ← GET/PUT konfigurasi
│   │       ├── guests/route.ts    ← CRUD tamu (butuh PIN)
│   │       ├── guest/route.ts     ← lookup 1 tamu (public)
│   │       ├── wishes/route.ts    ← RSVP + mirror cloud
│   │       ├── cloud/route.ts     ← push / pull / test Supabase
│   │       ├── media/route.ts     ← media:key → Supabase Storage
│   │       └── admin/stats/       ← statistik + zona berbahaya
│   ├── lib/
│   │   ├── settings.ts            ← skema AdminConfig (kompatibel repo GitHub)
│   │   ├── cloud.ts               ← sync Supabase Storage + fallback Postgres
│   │   ├── store.ts               ← store klien (settings + tamu + visibilitas)
│   │   └── guest.ts               ← helper WA & pencocokan nama
│   ├── db/schema.ts               ← tabel wishes / guests / settings (Drizzle)
│   └── components/
│       ├── invitation.tsx         ← sampul + hero + penyusun section
│       ├── sections-*.tsx         ← Greeting, Couple, Story, Gallery, RSVP…
│       ├── decor.tsx / ambient.tsx← SEMUA aksen animasi
│       └── admin/                 ← panel admin (tabs)
├── public/images/                 ← ilustrasi + dekorasi (WebP transparan)
├── drizzle.config.json
└── DEPLOY-GUIDE.md                ← file ini
```

**Selamat! 🎉 Undangan digital Ica & Iwan siap online.**
