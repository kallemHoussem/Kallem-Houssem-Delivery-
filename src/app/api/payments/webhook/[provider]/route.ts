import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;
  if (provider !== "konnect" && provider !== "cod") {
    return NextResponse.json({ error: "unsupported_provider" }, { status: 404 });
  }

  try {
    const adapter = getPaymentProvider(provider);
    const verification = await adapter.verifyWebhook(request);
    if (!verification.valid || !verification.providerRef) {
      return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment, error: lookupError } = await admin
      .from("payments")
      .select("id, checkout_id, amount, status")
      .eq("provider", provider)
      .eq("provider_ref", verification.providerRef)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json({ error: "payment_lookup_failed" }, { status: 500 });
    }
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
      const { error: updateError } = await admin
        .from("payments")
        .update({ status: verification.status, raw_event: verification.raw as object })
        .eq("id", payment.id);
      if (updateError) {
        return NextResponse.json({ error: "payment_update_failed" }, { status: 500 });
      }
    }

    // Keep this update retryable even if the payment row was marked paid by an earlier delivery.
    if (verification.status === "paid") {
      const { error: checkoutError } = await admin
        .from("checkouts")
        .update({ payment_status: "paid" })
        .eq("id", payment.checkout_id);
      if (checkoutError) {
        return NextResponse.json({ error: "checkout_update_failed" }, { status: 500 });
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    // Webhooks are public endpoints. Never disclose provider configuration or database errors.
    return NextResponse.json({ error: "webhook_error" }, { status: 500 });
  }
}