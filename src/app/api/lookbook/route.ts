import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LOOKBOOK_SET_SIZE, positionLookbookItems } from "@/lib/lookbookSlots";

export async function GET() {
  try {
    const items = await prisma.lookbookItem.findMany({
      orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    });
    return NextResponse.json(items);
  } catch {
    return NextResponse.json({ error: "Failed to fetch lookbook items" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const isBatch = Array.isArray(data?.items);
    const items: { title?: string; imageUrl: string; linkUrl?: string; isPublished?: boolean; slotIndex?: number }[] = isBatch ? data.items : [data];
    if (items.length < 1 || items.length > LOOKBOOK_SET_SIZE || items.some((item, index) =>
      !item || typeof item.imageUrl !== "string" || !item.imageUrl.trim() ||
      !Number.isInteger(item.slotIndex ?? index) || (item.slotIndex ?? index) < 0 || (item.slotIndex ?? index) >= LOOKBOOK_SET_SIZE
    ) || new Set(items.map((item, index) => item.slotIndex ?? index)).size !== items.length) {
      return NextResponse.json({ error: "Provide one to five images with unique slots from 1 to 5." }, { status: 400 });
    }

    // Reserve positions atomically, including when two sets are saved together.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const created = await prisma.$transaction(async (tx) => {
          const occupied = positionLookbookItems(await tx.lookbookItem.findMany({
            select: { id: true, orderIndex: true, createdAt: true },
          }));
          const nextPosition = (occupied.at(-1)?.position ?? -1) + 1;
          const setStart = isBatch ? Math.ceil(nextPosition / LOOKBOOK_SET_SIZE) * LOOKBOOK_SET_SIZE : nextPosition;
          return Promise.all(items.map((item, index) => tx.lookbookItem.create({
            data: {
              title: item.title || null,
              imageUrl: item.imageUrl,
              linkUrl: item.linkUrl || null,
              orderIndex: setStart + (isBatch ? (item.slotIndex ?? index) : 0),
              isPublished: item.isPublished ?? true,
            },
          })));
        }, { isolationLevel: "Serializable" });
        return NextResponse.json(isBatch ? created : created[0]);
      } catch (error) {
        if ((error as { code?: string }).code !== "P2034" || attempt === 2) throw error;
      }
    }
  } catch (error) {
    console.error("Failed to create lookbook item:", error);
    return NextResponse.json({ error: "Failed to create lookbook item" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("ids");
    if (!idsParam) {
      return NextResponse.json({ error: "No ids provided" }, { status: 400 });
    }
    const ids = idsParam.split(",").filter(Boolean);
    await prisma.lookbookItem.deleteMany({
      where: { id: { in: ids } },
    });
    return NextResponse.json({ success: true, count: ids.length });
  } catch (error) {
    console.error("Failed to delete lookbook items:", error);
    return NextResponse.json({ error: "Failed to delete lookbook items" }, { status: 500 });
  }
}
