import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const SERVICE = "kallem-houssem-delivery";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      { ok: false, service: SERVICE, checks: { database: "not_configured" } },
      { status: 503 },
    );
  }

  try {
    const supabase = createClient(url, anonKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, signal: AbortSignal.timeout(5000) }),
      },
    });

    const { error } = await supabase.from("stores").select("id").limit(1);
    if (error) {
      return NextResponse.json(
        { ok: false, service: SERVICE, checks: { database: "unavailable" } },
        { status: 503 },
      );
    }

    return NextResponse.json({
      ok: true,
      service: SERVICE,
      checks: { database: "ok" },
      ts: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, service: SERVICE, checks: { database: "unavailable" } },
      { status: 503 },
    );
  }
}
