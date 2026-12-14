import { config } from 'dotenv';

/**
 * URL database untuk test. Test memanggil reset() yang MENGOSONGKAN tabel, jadi tidak boleh
 * memakai database dev. Aturan: pakai TEST_DATABASE_URL bila ada; jika tidak, DATABASE_URL
 * dengan nama database ditambah "_test" (alkahfi_db -> alkahfi_db_test). Nama wajib berakhiran "_test".
 */
export function resolveTestDatabaseUrl(): string {
  config({ path: '.env.local' });
  config({ path: '.env' });

  const explicit = process.env.TEST_DATABASE_URL;
  const base = explicit || process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL belum diset (.env.local) — test butuh database.');

  const url = new URL(base);
  if (!explicit && !url.pathname.endsWith('_test')) url.pathname += '_test';
  if (!url.pathname.endsWith('_test')) {
    throw new Error(`Test menolak berjalan: nama database "${url.pathname.slice(1)}" tidak berakhiran "_test".`);
  }
  return url.toString();
}
