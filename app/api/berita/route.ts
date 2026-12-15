import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { berita } from '@/lib/db/schema';
import { desc, eq, like } from 'drizzle-orm';
import { generateSlug, slugify, uniqueSlug } from '@/lib/slug';
import { withActorNames, getActor } from '@/lib/audit';
import { isUrlGambar } from '@/lib/url-gambar';

export const dynamic = 'force-dynamic';

/** Mengambil daftar berita terbaru untuk ditampilkan (GET). */
export async function GET() {
  try {
    const data = await db.select().from(berita).orderBy(desc(berita.createdAt));
    return NextResponse.json(await withActorNames(data));
  } catch (error: any) {
    console.error('Error fetching berita:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * Menghitung slug unik untuk judul baru dengan memeriksa slug yang sudah ada
 * berawalan base, lalu menambahkan sufiks numerik bila terjadi bentrok.
 */
async function computeUniqueSlug(title: string): Promise<string> {
  const base = slugify(title);
  const conflicts = await db
    .select({ slug: berita.slug })
    .from(berita)
    .where(like(berita.slug, `${base}%`));
  return uniqueSlug(base, conflicts.map((c) => c.slug).filter(Boolean) as string[]);
}

/** Membuat berita baru beserta slug uniknya (POST). */
export async function POST(request: Request) {
  try {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { tag, author, img, desc: description, date, content, galeri } = body;
    const title = String(body.title ?? '').trim();

    if (!title || !description) {
      return NextResponse.json({ error: 'Title and description are required' }, { status: 400 });
    }

    const options = { day: 'numeric', month: 'long', year: 'numeric' } as const;
    const formattedDate = date || new Date().toLocaleDateString('id-ID', options);

    const slug = await computeUniqueSlug(title);

    const result = await db.insert(berita).values({
      title,
      tag: tag || 'Sosial',
      author: author || 'Admin',
      img: img || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=300',
      desc: description,
      content: content || description,
      date: formattedDate,
      slug,
      galeri: sanitizeGaleri(galeri),
      createdById: actor?.id ?? null,
      updatedById: actor?.id ?? null,
      updatedAt: new Date(),
    }).returning();

    const inserted = result[0];
    return NextResponse.json({ ...inserted, slug }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating berita:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

/** Menyaring input galeri: hanya URL string, maksimal 4, buang yang kosong. */
function sanitizeGaleri(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const bersih = input
    .filter(isUrlGambar)
    .map((g) => g.trim())
    .slice(0, 4);
  return bersih.length > 0 ? bersih : null;
}
