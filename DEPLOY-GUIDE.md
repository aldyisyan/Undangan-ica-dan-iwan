# 🚀 Deploy Guide — Vercel + Supabase (Sangat Simple)

Versi ini memakai **Supabase Storage saja**.
Tidak ada PostgreSQL, tidak ada Drizzle, tidak ada migration.

---

## Arsitektur

Semua data disimpan sebagai file JSON di bucket Supabase:

| File | Isi |
|------|-----|
| `site/settings.json` | semua konfigurasi undangan |
| `site/wishes.json` | semua RSVP & ucapan |
| `site/ping.txt` | tes koneksi |

Bucket default: **`invite`**

---

## 1. Push ke GitHub

Jalankan script bawaan dari project:

### Windows
```txt
push-ke-github.bat
```

### Mac / Linux / Git Bash
```bash
bash push-ke-github.sh
```

---

## 2. Setup Supabase

### A. Ambil URL dan Anon Key
Supabase → **Settings → API**

Salin:
- **Project URL** → `https://YOUR_PROJECT_REF.supabase.co`
- **anon public key** → `eyJhbGciOi...`

### B. Buat bucket
Supabase → **Storage** → **New bucket**
- Name: `invite`
- Aktifkan **Public bucket**

### C. Jalankan policy RLS
Supabase → **SQL Editor** → jalankan:

```sql
CREATE POLICY "allow_read" ON storage.objects
  FOR SELECT TO anon
  USING (bucket_id = 'invite');

CREATE POLICY "allow_insert" ON storage.objects
  FOR INSERT TO anon
  WITH CHECK (bucket_id = 'invite');

CREATE POLICY "allow_update" ON storage.objects
  FOR UPDATE TO anon
  USING (bucket_id = 'invite');

CREATE POLICY "allow_delete" ON storage.objects
  FOR DELETE TO anon
  USING (bucket_id = 'invite');
```

---

## 3. Setup Vercel

Vercel → **Project → Settings → Environment Variables**

Tambahkan:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Opsional:
```env
NEXT_PUBLIC_SUPABASE_BUCKET=invite
```

Setelah itu:
- Framework Preset = **Next.js**
- **Redeploy without cache**

---

## 4. Cek berhasil atau tidak

Buka:

```txt
https://YOUR-DOMAIN.vercel.app/api/health
```

### Jika berhasil:
```json
{
  "ok": true,
  "hint": "Supabase terhubung dan siap dipakai."
}
```

### Jika gagal:
API ini memberi penjelasan kenapa:
- env kosong
- URL salah
- key salah
- bucket belum public
- policy belum dibuat

---

## 5. Admin panel

Masuk ke:

```txt
https://YOUR-DOMAIN.vercel.app/admin
```

PIN default:
```txt
140626
```

Di halaman **Status Koneksi**, Anda akan melihat apakah Supabase sudah aktif.

---

## Catatan penting

- Karena semua data disimpan di Supabase Storage, Anda tidak perlu database lagi.
- Tombol “Uji Koneksi” cukup memastikan bucket + env sudah benar.
- RSVP tamu langsung masuk ke `site/wishes.json`.

---

## Checklist ringkas

- [ ] Bucket `invite` dibuat
- [ ] Bucket Public aktif
- [ ] 4 policy RLS dijalankan
- [ ] `NEXT_PUBLIC_SUPABASE_URL` diisi di Vercel
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` diisi di Vercel
- [ ] Redeploy Vercel
- [ ] `/api/health` menampilkan `ok:true`

Selesai — sesimple itu.
