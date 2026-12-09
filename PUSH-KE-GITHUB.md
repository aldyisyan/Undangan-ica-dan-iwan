# 📤 Cara Push Manual dari PC ke GitHub

Versi ini **sudah disederhanakan total**:
- ❌ tidak pakai PostgreSQL
- ❌ tidak pakai Drizzle / migration
- ✅ semua data disimpan di **Supabase Storage**
- ✅ yang dibutuhkan hanya **2 env variable** di Vercel

---

## 1. Download file yang benar

Gunakan file:
- **`undangan-final.zip`** ← paket utama

Ekstrak ke folder project Anda.

---

## 2. Cek isi wajib

Di dalam folder project harus ada:

```txt
src/
public/images/art/     ← 10 gambar JPG
public/images/decor/   ← 4 gambar WEBP
package.json
package-lock.json
vercel.json
DEPLOY-GUIDE.md
push-ke-github.sh
push-ke-github.bat
.env.example
```

Cek cepat:

```bash
find public/images -type f | wc -l
```

Hasilnya harus:
```bash
14
```

---

## 3. Push ke GitHub

### Windows
Klik dua kali:
```txt
push-ke-github.bat
```

### Mac / Linux / Git Bash
Jalankan:
```bash
bash push-ke-github.sh
```

Script akan:
1. cek gambar ada 14 file
2. `git add .`
3. cek `.env` / `.next` / `node_modules` tidak ikut
4. `git commit`
5. `git push --force`

---

## 4. Setting di Vercel

Masuk ke:

**Vercel → Project → Settings → Environment Variables**

Tambahkan:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Opsional:
```env
NEXT_PUBLIC_SUPABASE_BUCKET=invite
```

Lalu:
- Framework Preset = **Next.js**
- **Redeploy without cache**

---

## 5. Setup Supabase

### A. Buat bucket
- buka **Supabase → Storage**
- buat bucket: **invite**
- aktifkan **Public bucket**

### B. Jalankan 4 SQL policy RLS
Masuk ke **SQL Editor** lalu jalankan:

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

## 6. Cara cek berhasil

Buka:

```txt
https://YOUR-DOMAIN.vercel.app/api/health
```

Kalau berhasil, hasilnya seperti:

```json
{
  "ok": true,
  "hint": "Supabase terhubung dan siap dipakai."
}
```

Kalau gagal, endpoint ini memberi petunjuk:
- env variable belum di-set
- bucket belum public
- anon key salah
- policy RLS belum dibuat

---

## 7. Admin panel

Masuk:
```txt
https://YOUR-DOMAIN.vercel.app/admin
```

PIN default:
```txt
140626
```

Admin panel sekarang sederhana:
- **Statistik**
- **Ucapan**
- **Status Koneksi**

---

## Troubleshooting

### Uji Koneksi gagal
Cek:
1. `NEXT_PUBLIC_SUPABASE_URL` benar
2. `NEXT_PUBLIC_SUPABASE_ANON_KEY` benar
3. bucket `invite` ada
4. bucket `invite` Public
5. 4 policy RLS sudah dibuat
6. Vercel sudah **Redeploy**

### Gambar tidak muncul
Cek:
```bash
find public/images -type f | wc -l
```
Harus `14`.

### Build gagal karena image
Versi final ini **tidak memakai `@/assets`** lagi.
Kalau masih muncul error `@/assets/...`, berarti Anda masih push versi lama.
Ekstrak ulang ZIP final terbaru, lalu push lagi.
