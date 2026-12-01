export type CreatePaymentInput = {
  checkoutId: string;
  amountTnd: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  successUrl: string;
  failUrl: string;
  webhookUrl: string;
};

export type CreatePaymentResult = {
  providerRef: string;
  redirectUrl?: string;
};

export type WebhookVerification = {
  valid: boolean;
  providerRef: string;
  status: "paid" | "failed" | "pending";
  amountTnd?: number;
  raw: unknown;
};

export interface PaymentProvider {
  readonly name: string;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  verifyWebhook(request: Request): Promise<WebhookVerification>;
  refund(providerRef: string, amountTnd: number): Promise<{ ok: boolean; ref?: string }>;
}
