// Menyiapkan database test (dijalankan otomatis oleh `pretest`): buat bila belum ada, lalu sinkronkan skema.
import { execSync } from 'node:child_process';
import postgres from 'postgres';
import { resolveTestDatabaseUrl } from './test-db-url';

const url = resolveTestDatabaseUrl();
const admin = new URL(url);
const nama = admin.pathname.slice(1);
admin.pathname = '/postgres';

async function main() {
  const sql = postgres(admin.toString(), { max: 1 });
  try {
    const [{ ada }] = await sql`select exists(select 1 from pg_database where datname = ${nama}) as ada`;
    if (!ada) {
      await sql.unsafe(`create database "${nama}"`);
      console.log(`Database test "${nama}" dibuat.`);
    }
  } finally {
    await sql.end();
  }

  try {
    execSync('npx drizzle-kit push --force', { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
  } catch (e: any) {
    console.error(String(e.stdout || ''), String(e.stderr || ''));
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
