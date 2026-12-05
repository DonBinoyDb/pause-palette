import { normalizeProductCode } from "@/lib/productCode";
import { hasInvalidSilhouettePrice } from "@/lib/silhouettePricing";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const collectionId = searchParams.get("collectionId");

    const products = await prisma.product.findMany({
      where: collectionId ? { collectionId } : undefined,
      include: {
        collection: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error("[PRODUCTS_GET]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    let productCode: string | null;
    try { productCode = normalizeProductCode(body.productCode); }
    catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400 }); }
    if (hasInvalidSilhouettePrice(body.fits)) {
      return NextResponse.json({ error: "Silhouette prices must be valid non-negative numbers." }, { status: 400 });
    }
    const { name, slug, description, price, images, imageFit, imagePositions, hasSilhouette, fits, accordions, colors, categoryIds, sizes, collectionId, isPublished, isNew, isOutOfStock, fitGuideDescription, fitGuideImage, dispatchInfo } = body;

    if (!name || !slug || !price) {
      return new NextResponse("Missing required fields", { status: 400 });
    }

    let genderList: string[] = Array.isArray(body.gender) ? body.gender : [];
    if (genderList.length === 0 && Array.isArray(categoryIds) && categoryIds.length > 0) {
      const selectedCats = await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { slug: true, name: true }
      });
      selectedCats.forEach((c) => {
        const s = (c.slug || c.name || "").toLowerCase();
        if (s.includes("men") && !s.includes("women") && !genderList.includes("MEN")) genderList.push("MEN");
        if (s.includes("women") && !genderList.includes("WOMEN")) genderList.push("WOMEN");
      });
    }

    const product = await prisma.product.create({
      data: {
        name,
        ...(productCode ? { productCode } : {}),
        slug,
        description,
        price: parseFloat(price),
        images: images || [],
        imageFit: imageFit || "cover",
        imagePositions: imagePositions || {},
        hasSilhouette: hasSilhouette || false,
        fits: fits || [],
        accordions: accordions || [],
        colors: colors || [],
        categories: {
          connect: categoryIds?.map((id: string) => ({ id })) || []
        },
        gender: genderList,
        sizes: sizes || [],
        fitGuideDescription: fitGuideDescription || null,
        fitGuideImage: fitGuideImage || null,
        isPublished: isPublished || false,
        isNew: isNew ?? true,
        isOutOfStock: Boolean(isOutOfStock),
        dispatchInfo: dispatchInfo || "Thoughtfully made to order - Dispatches in 12-15 business days.",
        ...(collectionId ? { collection: { connect: { id: collectionId } } } : {})
      },
    });

    // Automatically place newly created product first in New Arrivals
    if (isNew !== false) {
      try {
        const settings = await prisma.newArrivalsSettings.findUnique({ where: { id: "singleton" } });
        if (settings) {
          const currentIds = (settings.productIds || []).filter((id: string) => id !== product.id);
          await prisma.newArrivalsSettings.update({
            where: { id: "singleton" },
            data: {
              productIds: [product.id, ...currentIds]
            }
          });
        }
      } catch (err) {
        console.warn("[PRODUCTS_POST] Could not prepend to new arrivals:", err);
      }
    }

    return NextResponse.json(product);
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "That product code or URL slug is already in use." }, { status: 409 });
    }
    console.error("[PRODUCTS_POST]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
