import { NextRequest, NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2';
import { withErrorHandling } from '@/lib/api-handler';
import { getPayPalConfig, verifyWebhookSignature, capturePayPalOrder } from '@/lib/paypal';
import { getPaymentOrder, updatePaymentOrderStatus } from '@/lib/payment-orders';
import { grantMembership, type PlanKey } from '@/lib/membership';
import { writeAudit } from '@/lib/audit';
import { getPool } from '@/lib/db';

interface PayPalResource {
  id?: string;
  supplementary_data?: {
    related_ids?: {
      order_id?: string;
    };
  };
}

interface PayPalWebhookEvent {
  event_type?: string;
  resource?: PayPalResource;
}

interface PlanKeyRow extends RowDataPacket {
  plan_key: string;
}

export async function POST(req: NextRequest) {
  return withErrorHandling(async () => {
    const cfg = await getPayPalConfig();
    if (!cfg)
      return NextResponse.json({ ok: false, error: 'paypal_not_configured' }, { status: 503 });

    const rawBody = await req.text();
    const headerObj: Record<string, string> = {};
    for (const [k, v] of req.headers.entries()) headerObj[k.toLowerCase()] = v;
    const ok = await verifyWebhookSignature({ cfg, rawBody, headers: headerObj });
    if (!ok) {
      await writeAudit({
        userId: null,
        event: 'paypal_webhook_rejected',
        metadata: { reason: 'signature_invalid' },
      });
      return NextResponse.json({ ok: false, error: 'invalid_signature' }, { status: 401 });
    }

    let event: unknown;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ ok: true });
    }
    // The payload is PayPal-shaped but untrusted: it is cast, not validated.
    // A non-object body still reaches the same property accesses as before.
    const payload = event as PayPalWebhookEvent;
    await writeAudit({
      userId: null,
      event: 'paypal_webhook_received',
      metadata: { event_type: payload.event_type, paypal_order_id: payload.resource?.id },
    });

    const orderId: string | undefined =
      payload.resource?.id ?? payload.resource?.supplementary_data?.related_ids?.order_id;
    if (!orderId) return NextResponse.json({ ok: true });

    const order = await getPaymentOrder(orderId);
    if (!order) return NextResponse.json({ ok: true });

    switch (payload.event_type) {
      case 'CHECKOUT.ORDER.APPROVED': {
        if (order.status === 'created') {
          await updatePaymentOrderStatus(orderId, 'approved');
          try {
            await capturePayPalOrder(orderId);
          } catch (err) {
            await updatePaymentOrderStatus(orderId, 'failed');
            // The caller is PayPal, but leaking the raw upstream/driver error
            // is still avoidable: log it server-side and return a stable code.
            console.error('[paypal] capture failed for order', orderId, err);
            return NextResponse.json({
              ok: true,
              data: { captured: false, error: 'capture_failed' },
            });
          }
        }
        return NextResponse.json({ ok: true });
      }
      case 'PAYMENT.CAPTURE.COMPLETED': {
        if (order.status === 'paid') return NextResponse.json({ ok: true });
        await updatePaymentOrderStatus(orderId, 'paid', new Date());
        const [planRows] = await getPool().query<PlanKeyRow[]>(
          `SELECT plan_key FROM membership_plans WHERE id = ?`,
          [order.planId],
        );
        if (planRows.length === 0) return NextResponse.json({ ok: true });
        const planKey = planRows[0].plan_key;
        try {
          await grantMembership({
            targetUserId: order.userId,
            planKey: planKey as PlanKey,
            grantedBy: null,
            source: 'paypal',
            sourcePaymentOrderId: order.id,
          });
          await writeAudit({
            userId: null,
            event: 'membership_granted_paypal',
            metadata: {
              targetUserId: order.userId,
              planKey,
              amount: order.amount,
              paymentOrderId: order.id,
            },
          });
        } catch (err) {
          const msg = (err as Error).message;
          if (!msg.includes('Duplicate') && !msg.includes('ER_DUP_ENTRY')) throw err;
        }
        return NextResponse.json({ ok: true });
      }
      default:
        return NextResponse.json({ ok: true });
    }
  });
}
