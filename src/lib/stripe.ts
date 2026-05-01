import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  // Don't throw at import time during build; surface a clear error when used.
  console.warn("STRIPE_SECRET_KEY is not set — checkout will fail until configured.");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder", {
  apiVersion: "2024-10-28.acacia",
});
