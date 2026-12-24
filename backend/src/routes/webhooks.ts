import express, { Router } from "express";
import { pool } from "../db/pool";
import { verifyBachsWebhookSignature } from "../services/bachs";
import { triggerReceiptEmailAsync } from "../services/receipt";
import { findTransactionByReference } from "../services/transactions";
import { decimalStringToKobo } from "../utils/fees";

const router = Router();

interface BachsWebhookEvent {
  id?: string;
  type?: string;
  event?: string;
  created_at?: string;
  data?: {
    id?: string;
    object?: string;
    status?: string;
    payment_status?: string;
    amount?: string | number;
    currency?: string;
    checkout_id?: string;
    reference?: string;
    metadata?: Record<string, string>;
    [key: string]: unknown;
  };
}

/**
 * POST /api/webhooks/bachs
 * Must receive raw JSON Buffer BEFORE express.json() middleware so that
 * `X-Bachs-Signature-V2` is verified against the exact raw request bytes.
 */
router.post(
  "/bachs",
  express.raw({ type: "application/json", limit: "2mb" }),
  async (req, res, next) => {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(typeof req.body === "string" ? req.body : "");

      const signatureHeader = req.header("X-Bachs-Signature-V2");
      const verification = verifyBachsWebhookSignature(rawBody, signatureHeader);

      if (!verification.valid) {
        console.warn(`[webhook:bachs] Rejected invalid signature: ${verification.reason}`);
        res.status(401).json({ error: verification.reason || "Invalid webhook signature" });
        return;
      }

      let event: BachsWebhookEvent;
      try {
        event = JSON.parse(rawBody.toString("utf8")) as BachsWebhookEvent;
      } catch {
        res.status(400).json({ error: "Invalid JSON payload" });
        return;
      }

      const eventType = (event.type || event.event || "").toLowerCase();
      const data = event.data ?? {};
      const reference =
        (typeof data.reference === "string" && data.reference.trim()) ||
        (typeof data.metadata?.reference === "string" && data.metadata.reference.trim()) ||
        "";
      const checkoutId =
        typeof data.checkout_id === "string" && data.checkout_id.trim()
          ? data.checkout_id.trim()
          : data.object === "checkout" && typeof data.id === "string"
          ? data.id.trim()
          : "";

      if (
        eventType === "collection.succeeded" ||
        eventType === "checkout.completed" ||
        eventType === "settlement.available"
      ) {
        const tx = reference
          ? await findTransactionByReference(reference)
          : checkoutId
          ? await lookupReferenceByCheckoutId(checkoutId)
          : null;

        if (!tx) {
          console.warn(
            `[webhook:bachs] ${eventType} for unknown ref=${reference} checkoutId=${checkoutId}`
          );
          res.status(200).json({ received: true, ignored: true, reason: "Transaction not found" });
          return;
        }

        // Idempotency: return 200 OK immediately if already SUCCESS
        if (tx.status === "SUCCESS") {
          res.status(200).json({ received: true, idempotent: true, status: "SUCCESS" });
          return;
        }

        // Verify exact currency (NGN)
        const currency = typeof data.currency === "string" ? data.currency.toUpperCase() : "";
        if (currency !== "NGN") {
          console.error(
            `[webhook:bachs] Currency mismatch for ${tx.reference}: expected NGN, got ${currency}`
          );
          res.status(400).json({ error: `Currency mismatch: expected NGN, got ${currency}` });
          return;
        }

        // Verify exact amount in integer Kobo (skip for partial split settlement.available events)
        if (eventType !== "settlement.available") {
          const paidAmountKobo = decimalStringToKobo(data.amount);
          const expectedAmountKobo = BigInt(tx.totalPaidKobo);
          if (paidAmountKobo === null || paidAmountKobo !== expectedAmountKobo) {
            console.error(
              `[webhook:bachs] Amount mismatch for ${tx.reference}: expected ${expectedAmountKobo} kobo, got ${paidAmountKobo}`
            );
            res.status(400).json({
              error: "Payment amount mismatch",
            });
            return;
          }
        }

        // Atomic transition to SUCCESS to guard against concurrent duplicate webhooks
        const updateRes = await pool.query(
          `
          UPDATE transactions
          SET status = 'SUCCESS',
              bachs_checkout_id = COALESCE(bachs_checkout_id, NULLIF($2, '')),
              gateway_response = $3::jsonb,
              paid_at = COALESCE(paid_at, NOW()),
              updated_at = NOW()
          WHERE reference = $1 AND status <> 'SUCCESS'
          RETURNING paid_at
          `,
          [tx.reference, checkoutId, JSON.stringify(event)]
        );

        if ((updateRes.rowCount ?? 0) === 0) {
          res.status(200).json({ received: true, idempotent: true, status: "SUCCESS" });
          return;
        }

        const paidAt = updateRes.rows[0]?.paid_at
          ? new Date(updateRes.rows[0].paid_at).toISOString()
          : new Date().toISOString();

        const { bachsCheckoutId: _omit, ...publicTx } = tx;
        triggerReceiptEmailAsync({
          ...publicTx,
          status: "SUCCESS",
          paidAt,
        });

        res.status(200).json({ received: true, status: "SUCCESS", reference: tx.reference });
        return;
      }

      if (eventType === "checkout.expired") {
        const tx = reference
          ? await findTransactionByReference(reference)
          : checkoutId
          ? await lookupReferenceByCheckoutId(checkoutId)
          : null;

        if (!tx) {
          res.status(200).json({ received: true, ignored: true, reason: "Transaction not found" });
          return;
        }

        // Never downgrade a SUCCESS transaction
        if (tx.status === "SUCCESS") {
          res.status(200).json({ received: true, idempotent: true, status: "SUCCESS" });
          return;
        }

        await pool.query(
          `
          UPDATE transactions
          SET status = 'FAILED',
              gateway_response = $2::jsonb,
              updated_at = NOW()
          WHERE reference = $1 AND status = 'PENDING'
          `,
          [tx.reference, JSON.stringify(event)]
        );

        res.status(200).json({ received: true, status: "FAILED", reference: tx.reference });
        return;
      }

      // Acknowledge unhandled webhook event types with 200 OK
      res.status(200).json({ received: true, ignored: true, eventType });
    } catch (err) {
      next(err);
    }
  }
);

async function lookupReferenceByCheckoutId(checkoutId: string) {
  const result = await pool.query<{ reference: string }>(
    "SELECT reference FROM transactions WHERE bachs_checkout_id = $1 LIMIT 1",
    [checkoutId]
  );
  const ref = result.rows[0]?.reference;
  return ref ? findTransactionByReference(ref) : null;
}

export default router;
