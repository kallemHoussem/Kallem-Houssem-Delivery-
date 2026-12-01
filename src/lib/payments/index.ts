import { CodPaymentProvider } from "./cod";
import { KonnectPaymentProvider } from "./konnect";
import type { PaymentProvider } from "./types";

export function getPaymentProvider(name: string): PaymentProvider {
  switch (name) {
    case "cod":
      return new CodPaymentProvider();
    case "konnect":
      return new KonnectPaymentProvider();
    default:
      throw new Error(`Unsupported payment provider: ${name}`);
  }
}
