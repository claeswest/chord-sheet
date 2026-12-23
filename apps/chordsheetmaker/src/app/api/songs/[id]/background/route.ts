import { NextResponse } from "next/server";
import sharp from "sharp";
import { auth } from "@/lib/auth";
import { prisma, isRecordNotFound } from "@/lib/prisma";

// GET /api/songs/[id]/background — a small copy of the song's picture, for its
// card in the library. The whole picture is about 150 KB and lives inside the
// song; this is a fraction of that. The address carries the song's last change
// (?v=…), so the browser may keep it for good.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) return new Response(null, { status: 401 });

  const { id } = await params;
  const song = await prisma.song.findFirst({
    where: { id, userId: session.user.id },
    select: { content: true },
  });
  const picture = (song?.content as { style?: { backgroundImage?: unknown } } | null)?.style?.backgroundImage;
  const data = typeof picture === "string" ? /^data:image\/[a-z+.-]+;base64,(.+)$/i.exec(picture)?.[1] : undefined;
  if (!data) return new Response(null, { status: 404 });

  try {
    const small = await sharp(Buffer.from(data, "base64")).resize({ width: 600, withoutEnlargement: true }).webp({ quality: 62 }).toBuffer();
    return new Response(new Uint8Array(small), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch {
    // Not a picture after all. The card shows the song's page colour.
    return new Response(null, { status: 404 });
  }
}

// PUT /api/songs/[id]/background — save background image separately (avoids large POST body)
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { backgroundImage } = await req.json();

  // Fetch existing content so we can merge (preserve other fields)
  const existing = await prisma.song.findFirst({
    where: { id, userId: session.user.id },
    select: { content: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const content = (existing.content as Record<string, unknown>) ?? {};
  const style = (content.style as Record<string, unknown>) ?? {};

  const updatedContent = {
    ...content,
    style: {
      ...style,
      backgroundImage: backgroundImage ?? null,
    },
  };

  // update(), not updateMany() — see isRecordNotFound in lib/prisma. The userId
  // stays in the filter, so this is still scoped to the owner.
  try {
    await prisma.song.update({
      where: { id, userId: session.user.id },
      data: { content: updatedContent, updatedAt: new Date() },
    });
  } catch (e) {
    if (isRecordNotFound(e)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    throw e;
  }

  return NextResponse.json({ ok: true });
}
