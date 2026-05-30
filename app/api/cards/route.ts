import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";

// GET /api/cards?mastery=1,2,3
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const masteryParam = searchParams.get("mastery");

  try {
    let cards;
    if (masteryParam) {
      const levels = masteryParam.split(",").map(Number);
      cards = await sql`
        SELECT * FROM cards
        WHERE mastery = ANY(${levels})
        ORDER BY updated_at DESC
      `;
    } else {
      cards = await sql`SELECT * FROM cards ORDER BY updated_at DESC`;
    }
    return NextResponse.json(cards);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

// POST /api/cards
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, line1, line2, line3 } = body;
  if (!title || !line1 || !line2 || !line3) {
    return NextResponse.json({ error: "All fields required" }, { status: 400 });
  }

  try {
    const [card] = await sql`
      INSERT INTO cards (title, line1, line2, line3, mastery)
      VALUES (${title}, ${line1}, ${line2}, ${line3}, 0)
      RETURNING *
    `;
    return NextResponse.json(card, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
