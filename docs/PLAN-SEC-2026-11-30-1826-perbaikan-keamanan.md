# Implementation Plan — Perbaikan Keamanan (S1–S3)

| Field | Value |
|---|---|
| **Doc ID** | `PLAN-SEC-2026-11-30` |
| **Dibuat** | 2026-11-30 18:26 WIB |
| **Induk** | `docs/IDEAS-RFM-2026-11-30-1826-roadmap-fitur.md` §2 |
| **Target executor** | Junior programmer / AI model tier rendah |
| **Stack** | Next.js 15 App Router · Better Auth 1.6 · Drizzle · node:test |
| **Status** | Ready to implement |
| **Estimasi** | 2–3 jam |
| **Prioritas** | **Kritis — kerjakan sebelum plan lain, deploy secepatnya** |
| **Branch** | `fix/keamanan-signup-guard` |

---

## 1. Ringkasan

Tiga celah:

| ID | Celah | Perbaikan |
|---|---|---|
| S1 | Siapa pun bisa daftar lewat `POST /api/auth/sign-up/email` dan otomatis login sebagai **admin** (role default `admin`, `autoSignIn: true`, layout admin hanya cek "ada sesi"). | Set `emailAndPassword.disableSignUp: true` di `lib/auth.ts`. |
| S2 | `POST /api/email` bisa dipanggil tanpa login, mengirim email bebas lewat akun Resend masjid. | **Hapus** file `app/api/email/route.ts` (tidak dipakai di mana pun). |
| S3 | 7 handler mutasi tidak menolak anonim: pengurus POST/PUT/DELETE, fasilitas POST/PUT/DELETE, profil PUT. | Tambah guard 401 di awal `try`, pola sama dengan `app/api/kegiatan/route.ts`. |

**Mengapa aman menutup sign-up:** akun admin dibuat oleh superadmin lewat `POST /api/users` (insert langsung ke tabel `user` + `account`, tidak lewat sign-up) dan oleh seed `lib/db/seed.ts`. Tidak ada UI yang memanggil `signUp`. Login, lupa password, ganti email tetap jalan.

## 2. Out of scope

- Rate limit / CAPTCHA form publik (S4) — plan terpisah.
- Penyimpanan upload permanen (S5) — cukup jalankan cek di §6 langkah 4 dan laporkan hasilnya.
- Pembatasan per role (admin vs superadmin) di route CMS — tidak diubah.

## 3. Daftar file

| Aksi | File |
|---|---|
| Modify | `lib/auth.ts` |
| Delete | `app/api/email/route.ts` |
| Modify | `app/api/pengurus/route.ts` |
| Modify | `app/api/pengurus/[id]/route.ts` |
| Modify | `app/api/fasilitas/route.ts` |
| Modify | `app/api/fasilitas/[id]/route.ts` |
| Modify | `app/api/profil/route.ts` |
| Modify | `test/api/pengurus.test.ts` |
| Modify | `test/api/fasilitas.test.ts` |
| Modify | `test/api/profil.test.ts` |
| Create | `test/api/auth-signup.test.ts` |

---

## 4. Langkah implementasi

### Langkah 0 — Buktikan celah S1 ada (sebelum mengubah kode)

Jalankan app lokal (`npm run dev`) lalu:

```bash
curl -i -X POST http://localhost:3000/api/auth/sign-up/email \
  -H 'content-type: application/json' \
  -H 'origin: http://localhost:3000' \
  -d '{"email":"penyusup@test.local","password":"rahasia123","name":"Penyusup"}'
```

Hasil yang diharapkan **sebelum** perbaikan: `HTTP 200` + header `set-cookie` sesi. Catat hasilnya di deskripsi PR. Lalu hapus user uji ini:

```sql
DELETE FROM "user" WHERE email = 'penyusup@test.local';
```

### Langkah 1 — Tutup sign-up (S1)

File `lib/auth.ts`, di dalam blok `emailAndPassword`, tambahkan **satu** properti setelah `enabled: true,`:

```ts
  emailAndPassword: {
    enabled: true,
    // Akun admin hanya dibuat superadmin via /api/users atau seed; pendaftaran publik ditutup.
    disableSignUp: true,
    autoSignIn: true,
```

Jangan ubah bagian lain.

### Langkah 2 — Hapus endpoint email uji (S2)

```bash
git rm app/api/email/route.ts
```

Jangan hapus `lib/email.ts` — masih dipakai `lib/auth.ts` untuk reset password & verifikasi email.

Cek tidak ada yang memanggilnya:

```bash
grep -rn "api/email" app components lib hooks test
```

Harus kosong.

### Langkah 3 — Guard 401 (S3)

Pola acuan (sudah dipakai di `app/api/kegiatan/route.ts`):

```ts
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
```

Aturan:
1. Taruh dua baris ini sebagai **baris pertama di dalam `try {`**, sebelum `await params` dan sebelum `request.json()`.
2. Jika handler sudah punya baris `const actor = await getActor();` di tengah, **hapus** baris lama itu (jangan dobel deklarasi).
3. Biarkan `actor?.id ?? null` apa adanya (tidak perlu dirapikan).
4. `getActor` sudah di-import di semua file ini. Jangan tambah import.

Daftar handler yang diubah:

| File | Handler | Ada `const actor` lama? |
|---|---|---|
| `app/api/pengurus/route.ts` | `POST` | Ya → pindahkan ke atas |
| `app/api/pengurus/[id]/route.ts` | `PUT` | Ya → pindahkan ke atas |
| `app/api/pengurus/[id]/route.ts` | `DELETE` | Tidak → tambahkan |
| `app/api/fasilitas/route.ts` | `POST` | Ya → pindahkan ke atas |
| `app/api/fasilitas/[id]/route.ts` | `PUT` | Ya → pindahkan ke atas |
| `app/api/fasilitas/[id]/route.ts` | `DELETE` | Tidak → tambahkan |
| `app/api/profil/route.ts` | `PUT` | Ya → pindahkan ke atas |

Contoh hasil akhir `DELETE` di `app/api/pengurus/[id]/route.ts`:

```ts
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    const result = await db.delete(pengurus)
    // ... sisanya tidak berubah
```

Jika ESLint mengeluh `actor` tidak dipakai di DELETE, ganti `const actor` menjadi `if (!(await getActor())) return NextResponse.json(...)` — tapi coba pola biasa dulu (`app/api/kegiatan/[id]/route.ts` DELETE memakai pola yang sama dan lolos lint).

GET **tetap publik**. Jangan tambah guard di GET.

### Langkah 4 — Perbarui test yang ada

Test `pengurus`, `fasilitas`, `profil` saat ini memanggil mutasi **tanpa sesi** dan mengharapkan sukses. Setelah Langkah 3 mereka akan gagal 401. Ikuti pola `test/api/kegiatan.test.ts`:

```ts
import { reset, closeDb, pengurus, db, user } from '../helpers/db';
import { auth } from '../../lib/auth';

// Kontrol sesi yang dikembalikan auth.api.getSession (headers() sudah di-stub global).
let currentSession: any = null;
(auth.api as any).getSession = async () => currentSession;

after(closeDb);
beforeEach(async () => {
  currentSession = { user: { id: 'p1', name: 'Editor' } };
  await reset(pengurus, user);
  await db.insert(user).values({ id: 'p1', email: 'editor.pengurus@test.local', name: 'Editor', role: 'admin' });
});
```

**Wajib insert user**: kolom `created_by_id` / `updated_by_id` punya foreign key ke `user.id`; tanpa baris user, insert akan gagal.

Pakai id & email unik per file:

| File test | id | email |
|---|---|---|
| `test/api/pengurus.test.ts` | `p1` | `editor.pengurus@test.local` |
| `test/api/fasilitas.test.ts` | `f1` | `editor.fasilitas@test.local` |
| `test/api/profil.test.ts` | `pr1` | `editor.profil@test.local` |

Untuk `profil.test.ts`: `reset(profilMasjid, user)`.

Lalu tambahkan test 401 untuk **setiap** handler yang diberi guard (total 7). Contoh:

```ts
test('POST /api/pengurus tanpa sesi -> 401', async () => {
  currentSession = null;
  const { status } = await call(POST, { method: 'POST', body: valid });
  assert.equal(status, 401);
  assert.equal((await db.select().from(pengurus)).length, 0);
});

test('DELETE /api/pengurus/[id] tanpa sesi -> 401 dan data tetap ada', async () => {
  const [{ id }] = await db.insert(pengurus).values({ nama: 'Tetap', foto: 'f', tingkat: 'pembina' }).returning();
  currentSession = null;
  const { status } = await call(DELETE, { method: 'DELETE', params: { id: String(id) } });
  assert.equal(status, 401);
  assert.equal((await db.select().from(pengurus)).length, 1);
});
```

Buat yang setara untuk: `PUT /api/pengurus/[id]`, `POST /api/fasilitas`, `PUT /api/fasilitas/[id]`, `DELETE /api/fasilitas/[id]`, `PUT /api/profil`.

### Langkah 5 — Test sign-up ditolak

Buat `test/api/auth-signup.test.ts`:

```ts
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { eq } from 'drizzle-orm';
import { auth } from '../../lib/auth';
import { closeDb, db, user } from '../helpers/db';

after(closeDb);

test('sign-up email publik ditolak dan tidak membuat user', async () => {
  const email = 'penyusup.signup@test.local';
  await db.delete(user).where(eq(user.email, email));
  await assert.rejects(
    auth.api.signUpEmail({ body: { email, password: 'rahasia123', name: 'Penyusup' } }),
    (err: any) => err?.body?.code === 'EMAIL_PASSWORD_SIGN_UP_DISABLED',
  );
  const rows = await db.select().from(user).where(eq(user.email, email));
  assert.equal(rows.length, 0);
});
```

Jika assertion error-code gagal karena bentuk error berbeda, `console.log(err)` sekali, sesuaikan pengecekan ke field yang memuat `EMAIL_PASSWORD_SIGN_UP_DISABLED`, lalu hapus `console.log`.

---

## 5. Verifikasi

| # | Perintah / aksi | Hasil yang diharapkan |
|---|---|---|
| 1 | `npm test` | Semua lulus, termasuk 7 test 401 baru + 1 test sign-up |
| 2 | `npx tsc --noEmit` | Tanpa error |
| 3 | `npm run lint` | Tidak ada error baru |
| 4 | Ulangi curl Langkah 0 | `HTTP 400`, body memuat `EMAIL_PASSWORD_SIGN_UP_DISABLED`, tanpa `set-cookie` |
| 5 | `curl -i -X POST http://localhost:3000/api/email -d '{}'` | `HTTP 404` |
| 6 | `curl -i -X POST http://localhost:3000/api/pengurus -H 'content-type: application/json' -d '{"nama":"x","foto":"f","tingkat":"pembina"}'` | `HTTP 401` |
| 7 | Login admin di browser → tambah/ubah/hapus pengurus, fasilitas, profil di `/admin/tentang` | Tetap berfungsi |
| 8 | Lupa password dari `/admin/forgot-password` | Email reset tetap terkirim |
| 9 | Superadmin membuat user baru di `/admin/users` | Tetap berfungsi, user baru bisa login |

---

## 6. Setelah deploy ke production (dikerjakan pemilik/lead, bukan junior)

1. **Audit akun**: karena celah S1 sudah ada sejak awal, cek apakah ada akun asing.
   ```sql
   SELECT id, email, name, role, created_at FROM "user" ORDER BY created_at;
   ```
   Bandingkan dengan daftar admin yang dikenal. **Jangan hapus tanpa persetujuan pemilik.** Bila ada akun asing:
   ```sql
   DELETE FROM session WHERE user_id = '<id>';
   DELETE FROM "user" WHERE id = '<id>';
   ```
2. Bila ada akun asing, periksa data yang diubah akun itu lewat kolom audit, mis.:
   ```sql
   SELECT 'berita' t, id, updated_at FROM berita WHERE updated_by_id = '<id>'
   UNION ALL SELECT 'pengurus', id, updated_at FROM pengurus WHERE updated_by_id = '<id>';
   ```
   (Ulangi untuk tabel lain yang punya `updated_by_id`.) Catatan: mutasi anonim lewat S3 tidak meninggalkan jejak audit (`updated_by_id` NULL).
3. Pertimbangkan rotasi `RESEND_API_KEY` dan cek log pengiriman di dashboard Resend untuk email yang tidak dikenal (akibat S2).
4. Cek volume upload (S5): `dokku storage:report al-kahfi`. Jika tidak ada mount untuk `/app/public/uploads`, laporkan ke pemilik.

## 7. Acceptance criteria

- [ ] Sign-up publik mengembalikan 400 `EMAIL_PASSWORD_SIGN_UP_DISABLED` dan tidak membuat user.
- [ ] `/api/email` tidak ada lagi (404).
- [ ] 7 handler mutasi mengembalikan 401 tanpa sesi dan tidak mengubah data.
- [ ] Semua alur admin yang ada (CRUD, lupa password, buat user) tetap berjalan.
- [ ] `npm test`, `tsc`, `lint` bersih.

## 8. Pesan commit yang disarankan

```
fix(auth): tutup sign-up publik, hapus /api/email, guard 401 pengurus/fasilitas/profil
```
