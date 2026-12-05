import { generateProductCode, normalizeProductCode } from "@/lib/productCode";
import { hasInvalidSilhouettePrice } from "@/lib/silhouettePricing";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        collection: true,
        categories: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();
    let productCode: string | undefined;
    if (data.productCode !== undefined) {
      try { productCode = normalizeProductCode(data.productCode) || generateProductCode(); }
      catch (error) { return NextResponse.json({ error: (error as Error).message }, { status: 400 }); }
    }
    if (hasInvalidSilhouettePrice(data.fits)) {
      return NextResponse.json({ error: "Silhouette prices must be valid non-negative numbers." }, { status: 400 });
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: { collectionId: true }
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    let genderList: string[] | undefined = Array.isArray(data.gender) ? data.gender : undefined;
    if ((!genderList || genderList.length === 0) && Array.isArray(data.categoryIds) && data.categoryIds.length > 0) {
      const selectedCats = await prisma.category.findMany({
        where: { id: { in: data.categoryIds } },
        select: { slug: true, name: true }
      });
      const inferred: string[] = [];
      selectedCats.forEach((c) => {
        const s = (c.slug || c.name || "").toLowerCase();
        if (s.includes("men") && !s.includes("women") && !inferred.includes("MEN")) inferred.push("MEN");
        if (s.includes("women") && !inferred.includes("WOMEN")) inferred.push("WOMEN");
      });
      if (inferred.length > 0) {
        genderList = inferred;
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(productCode !== undefined ? { productCode } : {}),
        name: data.name,
        slug: data.slug,
        description: data.description,
        price: parseFloat(data.price),
        ...(data.collectionId 
          ? { collection: { connect: { id: data.collectionId } } } 
          : existingProduct.collectionId 
             ? { collection: { disconnect: true } }
             : {}
        ),
        hasSilhouette: data.hasSilhouette ?? false,
        fits: data.fits || [],
        accordions: data.accordions || [],
        colors: data.colors || [],
        categories: {
          set: data.categoryIds?.map((id: string) => ({ id })) || []
        },
        ...(genderList !== undefined ? { gender: genderList } : {}),
        sizes: data.sizes || [],
        fitGuideDescription: data.fitGuideDescription || null,
        fitGuideImage: data.fitGuideImage || null,
        isPublished: data.isPublished,
        isNew: data.isNew ?? true,
        ...(data.isOutOfStock !== undefined ? { isOutOfStock: Boolean(data.isOutOfStock) } : {}),
        dispatchInfo: data.dispatchInfo !== undefined ? data.dispatchInfo : undefined,
        images: data.images || [],
        imageFit: data.imageFit !== undefined ? data.imageFit : undefined,
        imagePositions: data.imagePositions !== undefined ? data.imagePositions : undefined,
      },
    });

    if (data.isNew === true) {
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
        console.warn("[PRODUCTS_PUT] Could not prepend to new arrivals:", err);
      }
    }

    return NextResponse.json(product);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "That product code or URL slug is already in use." }, { status: 409 });
    }
    console.error("PUT /api/products/[id] error:", error);
    return NextResponse.json(
      { 
        error: error?.message || "Failed to update product",
        details: String(error)
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();

    const updateData: Record<string, any> = {};
    if (typeof data.isOutOfStock === "boolean") {
      updateData.isOutOfStock = data.isOutOfStock;
    }
    if (typeof data.isPublished === "boolean") {
      updateData.isPublished = data.isPublished;
    }
    if (typeof data.isNew === "boolean") {
      updateData.isNew = data.isNew;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(product);
  } catch (error: any) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update product" },
      { status: 500 }
    );
  }
}
