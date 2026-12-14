import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { galeri } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getActor } from '@/lib/audit';

/** Menghapus foto galeri berdasarkan ID (DELETE, butuh sesi login). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const result = await db.delete(galeri)
      .where(eq(galeri.id, numericId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: 'Galeri not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Foto deleted successfully', deleted: result[0] });
  } catch (error: any) {
    console.error('Error deleting galeri:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}

/** Mengubah judul/keterangan (dan foto bila dikirim) galeri berdasarkan ID (PUT, butuh sesi login). */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await getActor();
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const { title, img } = await request.json();
    if (typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const result = await db.update(galeri)
      .set({
        title: title.trim(),
        ...(img ? { img } : {}), // foto tidak berubah bila tidak dikirim
        updatedById: actor?.id ?? null,
        updatedAt: new Date(),
      })
      .where(eq(galeri.id, numericId))
      .returning();

    if (result.length === 0) {
      return NextResponse.json({ error: 'Galeri not found' }, { status: 404 });
    }

    return NextResponse.json(result[0]);
  } catch (error: any) {
    console.error('Error updating galeri:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
