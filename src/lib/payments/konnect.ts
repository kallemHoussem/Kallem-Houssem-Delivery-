import type { CreatePaymentInput, PaymentProvider, WebhookVerification } from "./types";

const BASE = process.env.KONNECT_API_URL ?? "https://api.konnect.network/api/v2";

export class KonnectPaymentProvider implements PaymentProvider {
  readonly name = "konnect";

  private getConfig() {
    const apiKey = process.env.KONNECT_API_KEY;
    const walletId = process.env.KONNECT_WALLET_ID;
    if (!apiKey || !walletId) {
      throw new Error("Konnect provider is not configured (missing KONNECT_API_KEY / KONNECT_WALLET_ID)");
    }
    return { apiKey, walletId };
  }

  async createPayment(input: CreatePaymentInput) {
    const { apiKey, walletId } = this.getConfig();
    const res = await fetch(`${BASE}/payments/init-payment`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({
        receiverWalletId: walletId,
        token: "TND",
        amount: Math.round(input.amountTnd * 1000), // millimes
        type: "immediate",
        orderId: input.checkoutId,
        firstName: input.customerName,
        phoneNumber: input.customerPhone,
        email: input.customerEmail,
        successUrl: input.successUrl,
        failUrl: input.failUrl,
        webhook: input.webhookUrl,
      }),
    });
    if (!res.ok) throw new Error(`Konnect init failed (${res.status})`);
    const data = (await res.json()) as { paymentRef: string; payUrl: string };
    return { providerRef: data.paymentRef, redirectUrl: data.payUrl };
  }

  async verifyWebhook(request: Request): Promise<WebhookVerification> {
    const { apiKey } = this.getConfig();
    const url = new URL(request.url);
    const paymentRef = url.searchParams.get("payment_ref") ?? "";
    if (!paymentRef) return { valid: false, providerRef: "", status: "failed", raw: null };

    const res = await fetch(`${BASE}/payments/${encodeURIComponent(paymentRef)}`, {
      headers: { "x-api-key": apiKey },
    });
    if (!res.ok) return { valid: false, providerRef: paymentRef, status: "failed", raw: null };
    const data = (await res.json()) as {
      payment?: { status?: string; amount?: number };
    };
    const st = data.payment?.status;
    return {
      valid: true,
      providerRef: paymentRef,
      status: st === "completed" ? "paid" : st === "failed" ? "failed" : "pending",
      amountTnd: typeof data.payment?.amount === "number" ? data.payment.amount / 1000 : undefined,
      raw: data,
    };
  }

  async refund() {
    return { ok: false };
  }
}
