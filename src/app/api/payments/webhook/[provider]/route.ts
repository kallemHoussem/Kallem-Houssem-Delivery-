import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  try {
    const adapter = getPaymentProvider(provider);
    const verification = await adapter.verifyWebhook(request);
    if (!verification.valid || !verification.providerRef) {
      return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment } = await admin
      .from("payments")
      .select("id, checkout_id, amount, status")
      .eq("provider", provider)
      .eq("provider_ref", verification.providerRef)
      .maybeSingle();

    if (!payment) {
      return NextResponse.json({ error: "payment_not_found" }, { status: 404 });
    }

    if (
      verification.amountTnd !== undefined &&
      Math.abs(Number(payment.amount) - verification.amountTnd) > 0.001
    ) {
      return NextResponse.json({ error: "amount_mismatch" }, { status: 400 });
    }

    if (payment.status !== "paid") {
      await admin
        .from("payments")
        .update({ status: verification.status, raw_event: verification.raw as object })
        .eq("id", payment.id);

      if (verification.status === "paid") {
        await admin
          .from("checkouts")
          .update({ payment_status: "paid" })
          .eq("id", payment.checkout_id);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "webhook_error" },
      { status: 500 },
    );
  }
}
