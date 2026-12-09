import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseJournalDate } from "@/lib/journalDate";

export async function GET() {
  try {
    const journals = await prisma.journal.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(journals);
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch journals" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const createdAt = data.date === undefined ? undefined : parseJournalDate(data.date);
    if (createdAt === null) {
      return NextResponse.json({ error: "Enter a valid journal date." }, { status: 400 });
    }

    const journal = await prisma.journal.create({
      data: {
        title: data.title,
        content: data.content,
        imageUrl: data.imageUrl,
        isPublished: data.isPublished,
        ...(createdAt && { createdAt }),
      },
    });
    return NextResponse.json(journal, { status: 201 });
  } catch (error: any) {
    console.error("POST Journal Error:", error);
    return NextResponse.json({ error: "Failed to create journal", details: error.message, stack: error.stack }, { status: 500 });
  }
}
