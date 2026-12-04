import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authHelpers";
import { prisma } from "@/lib/prisma";
import { collectPublishedSilhouettes } from "@/lib/silhouetteLibrary";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const excludeProductId = new URL(request.url).searchParams.get("excludeProductId");
    const products = await prisma.product.findMany({
      where: {
        isPublished: true,
        ...(excludeProductId ? { id: { not: excludeProductId } } : {}),
      },
      select: { name: true, fits: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    return NextResponse.json(collectPublishedSilhouettes(products));
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }
    console.error("[SILHOUETTES_GET]", error);
    return NextResponse.json({ error: "Could not load available silhouettes. Please retry." }, { status: 500 });
  }
}
