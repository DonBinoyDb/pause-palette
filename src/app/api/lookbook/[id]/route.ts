import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { LOOKBOOK_SET_SIZE, positionLookbookItems } from "@/lib/lookbookSlots";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const item = await prisma.lookbookItem.findUnique({ where: { id } });
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const positions = positionLookbookItems(await prisma.lookbookItem.findMany({
      select: { id: true, orderIndex: true, createdAt: true },
    }));
    const position = positions.find((entry) => entry.id === id)?.position ?? item.orderIndex;
    return NextResponse.json({
      ...item,
      setNumber: Math.floor(position / LOOKBOOK_SET_SIZE) + 1,
      slotNumber: (position % LOOKBOOK_SET_SIZE) + 1,
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch item" }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const data = await request.json();
    if (typeof data.imageUrl !== "string" || !data.imageUrl.trim()) {
      return NextResponse.json({ error: "Please upload an image before saving." }, { status: 400 });
    }
    const item = await prisma.lookbookItem.update({
      where: { id },
      data: {
        title: data.title,
        imageUrl: data.imageUrl,
        linkUrl: data.linkUrl,
        isPublished: data.isPublished,
      },
    });
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.lookbookItem.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
