import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authHelpers";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PRODUCT_SILHOUETTE_CATEGORIES, silhouetteCategoryKey } from "@/lib/silhouetteLibrary";

function categoryRequestError(error: unknown) {
  if (error instanceof Error && error.message === "FORBIDDEN") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }
  console.error("[SILHOUETTE_CATEGORIES]", error);
  return NextResponse.json({ error: "Could not load or save silhouette categories. Please retry." }, { status: 500 });
}

export async function GET() {
  try {
    await requireAdmin();
    const custom = await prisma.productSilhouetteCategory.findMany({
      select: { name: true },
      orderBy: { name: "asc" },
    });
    return NextResponse.json([...DEFAULT_PRODUCT_SILHOUETTE_CATEGORIES, ...custom.map(({ name }) => name)]);
  } catch (error) {
    return categoryRequestError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
    if (!name || name.length > 60) {
      return NextResponse.json({ error: "Enter a category name with 1 to 60 characters." }, { status: 400 });
    }

    const key = silhouetteCategoryKey(name);
    const builtIn = DEFAULT_PRODUCT_SILHOUETTE_CATEGORIES.find((category) => silhouetteCategoryKey(category) === key);
    if (builtIn) return NextResponse.json({ name: builtIn });

    const category = await prisma.productSilhouetteCategory.upsert({
      where: { key },
      update: { key },
      create: { key, name },
      select: { name: true },
    });
    return NextResponse.json(category);
  } catch (error) {
    return categoryRequestError(error);
  }
}
