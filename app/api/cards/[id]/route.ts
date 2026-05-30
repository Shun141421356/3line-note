import { NextRequest, NextResponse } from "next/server";
import sql from "@/lib/db";

// PATCH /api/cards/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  try {
    const [card] = await sql`
      UPDATE cards SET
        title = COALESCE(${body.title ?? null}, title),
        line1 = COALESCE(${body.line1 ?? null}, line1),
        line2 = COALESCE(${body.line2 ?? null}, line2),
        line3 = COALESCE(${body.line3 ?? null}, line3),
        mastery = COALESCE(${body.mastery ?? null}, mastery),
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(card);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

// DELETE /api/cards/[id]
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    await sql`DELETE FROM cards WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
