// Supabase Edge Function: emails the customer when the admin changes an order's status.
//
// Called from the admin panel (src/lib/notify.js) right after a status change.
// Only the store admin can trigger it: the caller's own login is used to read the
// order, so Row Level Security + is_admin() decide what it may see.
//
// Required secrets (Supabase Dashboard -> Edge Functions -> Secrets):
//   SMTP_USER   hammadshakir348@gmail.com
//   SMTP_PASS   a Gmail *App Password* (16 letters, not your normal password)
// Optional:
//   SMTP_HOST   default smtp.gmail.com
//   SMTP_PORT   default 465 (Supabase blocks 25 and 587, so keep 465)
//   SMTP_FROM   default "Zyran Fragrances <SMTP_USER>"
//   SITE_URL    e.g. https://zyranfragrances.com (adds a "Track your order" button)

import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6.9.16'

const STORE_NAME = 'Zyran Fragrances'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const STATUS_TEXT: Record<string, { title: string; line: string }> = {
  pending: { title: 'We received your order', line: 'Your order has been received and is waiting for confirmation.' },
  confirmed: { title: 'Your order is confirmed', line: 'Good news! We have confirmed your order and will start preparing it soon.' },
  processing: { title: 'Your order is being prepared', line: 'Your fragrances are being carefully packed.' },
  shipped: { title: 'Your order is on the way', line: 'Your order has been shipped and will reach you soon. Please keep cash ready for delivery.' },
  delivered: { title: 'Your order has been delivered', line: 'Your order has been delivered. We hope you love your new fragrance!' },
  cancelled: { title: 'Your order was cancelled', line: 'Your order has been cancelled. If this is unexpected, please contact us.' },
}

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

const rs = (v: unknown) => 'Rs. ' + Number(v || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    })

    const { data: isAdmin, error: adminErr } = await supabase.rpc('is_admin')
    if (adminErr || !isAdmin) return json({ error: 'Not authorized' }, 403)

    const { order_id } = await req.json().catch(() => ({}))
    if (!order_id) return json({ error: 'order_id is required' }, 400)

    const { data: order, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', order_id)
      .maybeSingle()
    if (error || !order) return json({ error: 'Order not found' }, 404)
    if (!order.email) return json({ skipped: true, reason: 'Order has no email' })

    const user = Deno.env.get('SMTP_USER')
    const pass = Deno.env.get('SMTP_PASS')
    if (!user || !pass) return json({ error: 'Email is not set up (SMTP_USER / SMTP_PASS missing)' }, 500)

    const port = Number(Deno.env.get('SMTP_PORT') ?? 465)
    const transporter = nodemailer.createTransport({
      host: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com',
      port,
      secure: port === 465,
      auth: { user, pass },
    })

    const info = STATUS_TEXT[order.status] ?? { title: `Order status: ${order.status}`, line: '' }
    const siteUrl = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '')

    const items = (order.order_items ?? [])
      .map(
        (it: any) =>
          `<tr><td style="padding:6px 0;color:#efe8dc">${esc(it.product_name)} <span style="color:#9a907f">(${esc(it.size_ml)}ml × ${esc(it.quantity)})</span></td>` +
          `<td style="padding:6px 0;text-align:right;color:#efe8dc">${rs(it.line_total)}</td></tr>`,
      )
      .join('')

    const html = `<!doctype html><html><body style="margin:0;background:#0a0908;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
  <div style="text-align:center;letter-spacing:6px;color:#c9a96e;font-size:22px;margin-bottom:28px">ZYRAN</div>
  <div style="background:#17140f;border:1px solid #3a3224;border-radius:14px;padding:28px">
    <p style="color:#9a907f;margin:0 0 6px;font-size:13px">Order ${esc(order.order_number)}</p>
    <h1 style="color:#efe8dc;font-size:24px;margin:0 0 14px;font-weight:normal">${esc(info.title)}</h1>
    <p style="color:#cfc6b6;line-height:1.6;margin:0 0 20px">Hi ${esc(order.customer_name)}, ${esc(info.line)}</p>
    <p style="margin:0 0 22px"><span style="display:inline-block;background:#c9a96e;color:#0a0908;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:bold;text-transform:uppercase;letter-spacing:1px">${esc(order.status)}</span></p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;border-top:1px solid #3a3224;padding-top:10px">${items}
      <tr><td style="padding:10px 0 0;color:#c9a96e;font-weight:bold">Total</td><td style="padding:10px 0 0;text-align:right;color:#c9a96e;font-weight:bold">${rs(order.total)}</td></tr>
    </table>
    <p style="color:#9a907f;font-size:13px;line-height:1.6;margin:20px 0 0">Delivering to ${esc(order.address)}, ${esc(order.city)} · Cash on delivery</p>
    ${siteUrl ? `<p style="text-align:center;margin:26px 0 0"><a href="${siteUrl}/account/orders" style="background:#c9a96e;color:#0a0908;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold;font-size:14px">Track your order</a></p>` : ''}
  </div>
  <p style="text-align:center;color:#6f6656;font-size:12px;margin-top:22px">Questions? WhatsApp us at 0304 5999511 or reply to this email.</p>
</div></body></html>`

    const text = `${info.title}\n\nHi ${order.customer_name}, ${info.line}\n\nOrder: ${order.order_number}\nStatus: ${order.status}\nTotal: ${rs(order.total)}\n${siteUrl ? `\nTrack your order: ${siteUrl}/account/orders\n` : ''}\nQuestions? WhatsApp 0304 5999511`

    await transporter.sendMail({
      from: Deno.env.get('SMTP_FROM') ?? `${STORE_NAME} <${user}>`,
      to: order.email,
      replyTo: user,
      subject: `${info.title} — order ${order.order_number}`,
      text,
      html,
    })

    return json({ sent: true, to: order.email })
  } catch (err) {
    console.error(err)
    return json({ error: err instanceof Error ? err.message : 'Failed to send email' }, 500)
  }
})
