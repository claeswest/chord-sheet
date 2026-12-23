import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Add song to category
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: categoryId } = await params;
  const { songId } = await req.json();

  // Verify ownership
  const [category, song] = await Promise.all([
    prisma.category.findFirst({ where: { id: categoryId, userId: session.user.id } }),
    prisma.song.findFirst({ where: { id: songId, userId: session.user.id } }),
  ]);
  if (!category || !song) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Last in the running order. Without a place of its own every added song got
  // 0, and jumped to the top of the setlist the next time it was opened.
  await prisma.$executeRaw`
    INSERT INTO "SongCategory" ("songId", "categoryId", "order")
    SELECT ${songId}, ${categoryId}, COALESCE(MAX("order"), -1) + 1
    FROM "SongCategory" WHERE "categoryId" = ${categoryId}
    ON CONFLICT DO NOTHING
  `;

  return NextResponse.json({ ok: true });
}

// Reorder songs within a category — body: { songIds: string[] } in new order
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: categoryId } = await params;
  const { songIds } = await req.json() as { songIds: string[] };
  if (!Array.isArray(songIds)) return NextResponse.json({ error: "songIds required" }, { status: 400 });

  // Verify category ownership
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId: session.user.id } });
  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Update order using the compound primary key — updateMany can miss composite PK rows
  await Promise.all(
    songIds.map((songId, idx) =>
      prisma.songCategory.update({
        where: { songId_categoryId: { songId, categoryId } },
        data: { order: idx },
      })
    )
  );

  return NextResponse.json({ ok: true });
}

// Remove song from category
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: categoryId } = await params;
  const { songId } = await req.json();

  // Only from a setlist of their own.
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId: session.user.id }, select: { id: true } });
  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.songCategory.deleteMany({ where: { songId, categoryId } });
  return NextResponse.json({ ok: true });
}
