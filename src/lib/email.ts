import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
const resend = apiKey ? new Resend(apiKey) : null;

type OrderItemSummary = {
  name: string;
  sku: string;
  quantity: number;
  unitPriceCents: number;
};

type OrderEmailPayload = {
  orderId: string;
  customerEmail: string;
  customerName?: string | null;
  shipping?: Record<string, unknown> | null;
  items: OrderItemSummary[];
  subtotalCents: number;
  totalCents: number;
  currency: string;
  promoCode?: string | null;
};

function formatMoney(cents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

function renderHtml(payload: OrderEmailPayload) {
  const rows = payload.items
    .map(
      (i) => `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${i.name}<br><small style="color:#888">${i.sku}</small></td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:center;">${i.quantity}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${formatMoney(
            i.unitPriceCents * i.quantity,
            payload.currency,
          )}</td>
        </tr>`,
    )
    .join("");

  const shipping = payload.shipping
    ? `<p><strong>Ship to:</strong><br>${Object.values(payload.shipping)
        .filter(Boolean)
        .join("<br>")}</p>`
    : "";

  const promo = payload.promoCode
    ? `<p><strong>Dealer code:</strong> ${payload.promoCode}</p>`
    : "";

  return `<!doctype html>
  <html>
    <body style="font-family:system-ui,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 16px;">New order received</h2>
      <p><strong>Order:</strong> ${payload.orderId}<br>
         <strong>Customer:</strong> ${payload.customerName ?? ""} &lt;${payload.customerEmail}&gt;</p>
      ${shipping}
      ${promo}
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <thead>
          <tr style="background:#f6f3ee;">
            <th style="text-align:left;padding:8px;">Item</th>
            <th style="text-align:center;padding:8px;">Qty</th>
            <th style="text-align:right;padding:8px;">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding:8px;text-align:right;"><strong>Subtotal</strong></td>
            <td style="padding:8px;text-align:right;">${formatMoney(payload.subtotalCents, payload.currency)}</td>
          </tr>
          <tr>
            <td colspan="2" style="padding:8px;text-align:right;"><strong>Total charged</strong></td>
            <td style="padding:8px;text-align:right;"><strong>${formatMoney(payload.totalCents, payload.currency)}</strong></td>
          </tr>
        </tfoot>
      </table>
    </body>
  </html>`;
}

export async function sendOrderNotification(payload: OrderEmailPayload) {
  const to = process.env.ORDER_NOTIFICATION_EMAIL;
  const from = process.env.ORDER_FROM_EMAIL ?? "orders@example.com";
  if (!resend || !to) {
    console.warn("Resend not configured — skipping order email", { orderId: payload.orderId });
    return;
  }
  await resend.emails.send({
    from,
    to,
    subject: `New order ${payload.orderId} — ${formatMoney(payload.totalCents, payload.currency)}`,
    html: renderHtml(payload),
    replyTo: payload.customerEmail,
  });
}
