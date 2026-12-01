import type { CreatePaymentInput, PaymentProvider } from "./types";

export class CodPaymentProvider implements PaymentProvider {
  readonly name = "cod";

  async createPayment(input: CreatePaymentInput) {
    return { providerRef: `cod-${input.checkoutId}` };
  }

  async verifyWebhook() {
    return { valid: false, providerRef: "", status: "failed" as const, raw: null };
  }

  async refund() {
    return { ok: true };
  }
}
