import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

const OrderEmailInput = z.object({
  toEmail: z.string().trim().email().max(200),
  orderId: z.string().trim().min(2).max(120),
  totalNaira: z.number().int().min(0),
  meetupZone: z.string().trim().min(2).max(200),
  pin: z.string().trim().min(4).max(8),
  itemsSummary: z.string().trim().min(1).max(500),
});

export const sendMarketOrderEmail = createServerFn({ method: 'POST' })
  .inputValidator((data) => OrderEmailInput.parse(data))
  .handler(async ({ data }): Promise<{ sent: boolean }> => {
    const apiKey = process.env['BREVO_API_KEY'];
    if (!apiKey) return { sent: false };

    const htmlContent = `
      <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
        <h2 style="margin:0 0 8px;color:#0d1b3d;">Campulse Market · Order Confirmed</h2>
        <p style="margin:0 0 16px;color:#475569;font-size:14px;">Order <strong>${data.orderId}</strong> is locked safely in escrow.</p>
        <div style="background:#0d1b3d;color:#ffffff;padding:16px;border-radius:10px;text-align:center;margin-bottom:16px;">
          <div style="font-size:12px;opacity:0.85;">Your 4-Digit Handover PIN</div>
          <div style="font-size:28px;font-weight:800;letter-spacing:6px;color:#facc15;margin-top:4px;">${data.pin}</div>
          <div style="font-size:11px;opacity:0.8;margin-top:4px;">Inspect your item first before sharing this PIN.</div>
        </div>
        <p style="font-size:13px;margin:6px 0;"><strong>Items:</strong> ${data.itemsSummary}</p>
        <p style="font-size:13px;margin:6px 0;"><strong>Total (Escrow):</strong> ₦${data.totalNaira.toLocaleString('en-NG')}</p>
        <p style="font-size:13px;margin:6px 0;"><strong>Meetup Zone:</strong> ${data.meetupZone}</p>
      </div>
    `;

    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Campulse Market', email: 'noreply@mycampulse.app' },
          to: [{ email: data.toEmail }],
          subject: `Campulse Market Order ${data.orderId} — Handover PIN ${data.pin}`,
          htmlContent,
        }),
      });
      return { sent: res.ok };
    } catch {
      return { sent: false };
    }
  });
