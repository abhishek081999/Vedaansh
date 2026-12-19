import crypto from 'crypto'
import { redis } from '@/lib/redis'
import { logSecurityEvent } from '@/lib/security/events'
import { getClientIp } from '@/lib/security/rateLimit'
import { redactForLog } from '@/lib/security/safeLog'
import { activatePayment, revokePayment } from '@/lib/services/activation'
import { recordPaymentEvent } from '@/lib/services/paymentEvents'

// ── HMAC verification ─────────────────────────────────────────

function verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
  if (!/^[a-f0-9]{64}$/.test(signature)) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex')
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
}

function replayKey(eventType: string, rawBody: string): string {
  const fingerprint = crypto.createHash('sha256').update(`${eventType}:${rawBody}`).digest('hex')
  return `webhook:razorpay:seen:${fingerprint}`
}

// ── Event payloads ────────────────────────────────────────────
// Only the fields we read. Values come from a signature-verified body, but are still
// untrusted in shape: every access stays optional and activatePayment() re-validates.

interface RazorpayPaymentEntity {
  id?: string
  order_id?: string | null
  amount?: unknown
  amount_refunded?: unknown
  currency?: unknown
  /** payment.failed only. */
  error_description?: unknown
  error_reason?: unknown
  notes?: { userId?: unknown; plan?: unknown; [key: string]: unknown } | null
}

interface RazorpayWebhookPayload {
  payment?: { entity?: RazorpayPaymentEntity }
  refund?: { entity?: { payment_id?: string; amount?: unknown } }
  dispute?: { entity?: { payment_id?: string } }
}

interface RazorpayWebhookEvent {
  event: string
  payload?: RazorpayWebhookPayload
}

// ── Event handlers ────────────────────────────────────────────

async function handlePaymentCaptured(payload: RazorpayWebhookPayload | undefined) {
  const payment = payload?.payment?.entity
  // Payments without plan notes did not come from our checkout.
  if (!payment?.id || !payment.notes?.userId || !payment.notes?.plan) return

  const activated = await activatePayment({ ...payment, id: payment.id }, 'payment.captured')
  if (!activated.ok) {
    // Signed by Razorpay but unusable, so a retry would fail the same way.
    logSecurityEvent('webhook_activation_rejected', redactForLog({ paymentId: payment.id, reason: activated.error }))
    await recordPaymentEvent({
      kind: 'activation_rejected',
      userId: payment.notes.userId,
      orderId: payment.order_id,
      paymentId: payment.id,
      plan: payment.notes.plan,
      interval: payment.notes.interval,
      amount: payment.amount,
      currency: payment.currency,
      message: activated.error,
    })
  }
}

/** A failed attempt. Nothing to change: the user can try again. Logged for the admin payments page. */
async function handlePaymentFailed(payload: RazorpayWebhookPayload | undefined) {
  const payment = payload?.payment?.entity
  // Payments without plan notes did not come from our checkout.
  if (!payment?.id || !payment.notes?.userId) return
  const reason = [payment.error_description, payment.error_reason]
    .filter((v): v is string => typeof v === 'string' && v.length > 0)
    .join(' — ')
  await recordPaymentEvent({
    kind: 'payment_failed',
    userId: payment.notes.userId,
    orderId: payment.order_id,
    paymentId: payment.id,
    plan: payment.notes.plan,
    interval: payment.notes.interval,
    amount: payment.amount,
    currency: payment.currency,
    message: reason || undefined,
  })
}

async function handleRefundProcessed(payload: RazorpayWebhookPayload | undefined) {
  const refund = payload?.refund?.entity
  const payment = payload?.payment?.entity
  const paymentId = refund?.payment_id ?? payment?.id
  if (!paymentId) return

  // amount_refunded is the running total. refund.amount covers this refund only.
  const refundedAmount = Number(payment?.amount_refunded ?? refund?.amount)
  await revokePayment(paymentId, 'refund', Number.isFinite(refundedAmount) ? refundedAmount : null)
}

async function handleDisputeLost(payload: RazorpayWebhookPayload | undefined) {
  const paymentId = payload?.payment?.entity?.id ?? payload?.dispute?.entity?.payment_id
  if (paymentId) await revokePayment(paymentId, 'dispute_lost')
}

export async function processRazorpayWebhook(req: Request) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!webhookSecret) {
    console.error('[webhook/razorpay] RAZORPAY_WEBHOOK_SECRET not set')
    const status = process.env.NODE_ENV === 'production' ? 503 : 500
    return Response.json({ error: 'Webhook secret not configured' }, { status })
  }

  const rawBody  = await req.text()
  const signature = req.headers.get('x-razorpay-signature') ?? ''

  if (!verifyWebhookSignature(rawBody, signature, webhookSecret)) {
    logSecurityEvent('webhook_signature_invalid', { provider: 'razorpay', ip: getClientIp(req) })
    await recordPaymentEvent({ kind: 'webhook_signature_invalid' })
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  let event: RazorpayWebhookEvent
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const seenKey = replayKey(event.event, rawBody)
  if (await redis.get<string>(seenKey)) {
    return Response.json({ received: true, duplicate: true })
  }

  try {
    switch (event.event) {
      case 'payment.captured':
        await handlePaymentCaptured(event.payload)
        break
      case 'refund.processed':
        await handleRefundProcessed(event.payload)
        break
      case 'payment.failed':
        await handlePaymentFailed(event.payload)
        break
      case 'payment.dispute.lost':
        await handleDisputeLost(event.payload)
        break
      default:
        break
    }

    // Marked only after success, so Razorpay's retry of a failed delivery is still processed.
    // 6h window limits cache growth; the handlers are safe to repeat after that.
    await redis.set(seenKey, '1', 6 * 60 * 60)

    return Response.json({ received: true })

  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown'
    console.error('[webhook/razorpay] Handler error:', redactForLog({ event: event.event, message }))
    const payment = event.payload?.payment?.entity
    await recordPaymentEvent({
      kind: 'webhook_error',
      userId: payment?.notes?.userId,
      orderId: payment?.order_id,
      paymentId: payment?.id ?? event.payload?.refund?.entity?.payment_id,
      message: `${event.event}: ${message}`,
    })
    return Response.json({ error: 'Handler failed' }, { status: 500 })
  }
}
