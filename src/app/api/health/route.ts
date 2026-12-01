import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ ok: true, service: "kallem-houssem-delivery", ts: new Date().toISOString() });
}
