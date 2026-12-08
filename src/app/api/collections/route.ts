import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const collections = await prisma.collection.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(collections);
  } catch (error) {
    console.error("[COLLECTIONS_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, slug, description, detailDescription = description, coverImage, images } = body;

    if (!name || !slug) {
      return new NextResponse("Name and slug are required", { status: 400 });
    }

    const imageArray = Array.isArray(images)
      ? images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
      : [];

    const effectiveCover = coverImage || (imageArray.length > 0 ? imageArray[0] : null);

    const collection = await prisma.collection.create({
      data: {
        name,
        slug,
        description,
        detailDescription,
        coverImage: effectiveCover,
        images: imageArray,
      },
    });

    return NextResponse.json(collection);
  } catch (error) {
    console.error("[COLLECTIONS_POST]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
