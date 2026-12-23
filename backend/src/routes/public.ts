import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { HttpError } from "../middleware/errorHandler";
import { createCheckoutSession, retrieveCheckoutSession } from "../services/bachs";
import { generateReceiptPdfBuffer, triggerReceiptEmailAsync } from "../services/receipt";
import {
  findTransactionByReference,
  findTransactionByReferenceOrMatric,
} from "../services/transactions";
import type { CheckoutInitializeResponse, VerifyResponse } from "../types/edupay";
import { calculateFeeBreakdown, decimalStringToKobo } from "../utils/fees";
import {
  groupLevelDuesByAssociation,
  mapPublicAssociation,
  type AssociationRow,
  type LevelDueRow,
} from "../utils/mappers";

const router = Router();

const checkoutInitializeSchema = z.object({
  institutionName: z.string().trim().max(200).optional(),
  associationId: z.string().trim().min(1, "associationId is required"),
  studentMatricNo: z.string().trim().min(1, "studentMatricNo is required").max(50),
  studentName: z.string().trim().min(2, "studentName is required").max(160),
  studentEmail: z.string().trim().email("Valid studentEmail is required"),
  studentLevel: z.enum(["100L", "200L", "300L", "400L", "500L"]),
  academicSession: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "academicSession must match YYYY/YYYY format"),
});

function generateReference(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `EDP-${year}-${suffix}`;
}

/**
 * GET /api/associations
 * Public list of active associations for Student Checkout selector.
 * Never exposes bank account numbers or Bachs account IDs.
 */
router.get("/associations", async (_req, res, next) => {
  try {
    const [assocRes, duesRes] = await Promise.all([
      pool.query<AssociationRow>(
        `
        SELECT
          id, name, type, dues_amount_kobo, platform_fee_kobo,
          academic_session, bank_code, bank_name, account_number,
          account_name, bachs_account_id, is_active
        FROM associations
        WHERE is_active = TRUE
        ORDER BY name ASC
        `
      ),
      pool.query<LevelDueRow>(
        `
        SELECT ald.association_id, ald.level, ald.dues_amount_kobo
        FROM association_level_dues ald
        INNER JOIN associations a ON a.id = ald.association_id
        WHERE a.is_active = TRUE
        `
      ),
    ]);

    const levelDuesMap = groupLevelDuesByAssociation(duesRes.rows);

    res.status(200).json({
      associations: assocRes.rows.map((row) =>
        mapPublicAssociation(row, levelDuesMap.get(row.id))
      ),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/checkout/initialize
 * Computes exact Bachs gross-up fee breakdown in integer Kobo, persists a
 * PENDING transaction, and creates a Bachs Split Pay checkout session.
 *
 * In dev mode with empty BACHS_SECRET_KEY, uses a clean mock checkout fallback
 * and marks the transaction SUCCESS so the full frontend flow can be tested locally.
 */
router.post("/checkout/initialize", async (req, res, next) => {
  try {
    const payload = checkoutInitializeSchema.parse(req.body);

    const assocRes = await pool.query<AssociationRow>(
      `
      SELECT
        id, name, type, dues_amount_kobo, platform_fee_kobo,
        academic_session, bank_code, bank_name, account_number,
        account_name, bachs_account_id, is_active
      FROM associations
      WHERE id = $1 AND is_active = TRUE
      LIMIT 1
      `,
      [payload.associationId]
    );

    const assoc = assocRes.rows[0];
    if (!assoc) {
      throw new HttpError(404, "Selected association was not found or is inactive");
    }

    const levelDueRes = await pool.query<{ dues_amount_kobo: string }>(
      `
      SELECT dues_amount_kobo
      FROM association_level_dues
      WHERE association_id = $1 AND level = $2
      LIMIT 1
      `,
      [assoc.id, payload.studentLevel]
    );

    const levelDueRow = levelDueRes.rows[0];
    if (!levelDueRow) {
      throw new HttpError(
        400,
        `Level ${payload.studentLevel} is not available for ${assoc.name}`
      );
    }

    const duesAmountKobo = Number(levelDueRow.dues_amount_kobo);
    const platformFeeKobo = Number(assoc.platform_fee_kobo);
    const breakdown = calculateFeeBreakdown(duesAmountKobo, platformFeeKobo);
    const reference = generateReference();
    const matricNormalized = payload.studentMatricNo.toUpperCase();

    const bachsSession = await createCheckoutSession({
      reference,
      bachsAccountId: assoc.bachs_account_id,
      duesAmountKobo: breakdown.duesAmountKobo,
      platformFeeKobo: breakdown.platformFeeKobo,
      totalPaidKobo: breakdown.totalPaidKobo,
      studentName: payload.studentName,
      studentEmail: payload.studentEmail.toLowerCase(),
      studentMatricNo: matricNormalized,
      studentLevel: payload.studentLevel,
      academicSession: payload.academicSession,
      associationId: assoc.id,
      associationName: assoc.name,
      institutionName: payload.institutionName,
    });

    const initialStatus = bachsSession.mockMode ? "SUCCESS" : "PENDING";
    const paidAt = bachsSession.mockMode ? new Date().toISOString() : null;

    await pool.query(
      `
      INSERT INTO transactions (
        reference, bachs_checkout_id, status, institution_name, academic_session,
        student_matric_no, student_name, student_email, student_level,
        association_id, dues_amount_kobo, platform_fee_kobo, gateway_fee_kobo,
        total_paid_kobo, currency, gateway_response, paid_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'NGN', $15::jsonb, $16)
      `,
      [
        reference,
        bachsSession.checkoutId,
        initialStatus,
        payload.institutionName ?? null,
        payload.academicSession,
        matricNormalized,
        payload.studentName,
        payload.studentEmail.toLowerCase(),
        payload.studentLevel,
        assoc.id,
        breakdown.duesAmountKobo,
        breakdown.platformFeeKobo,
        breakdown.gatewayFeeKobo,
        breakdown.totalPaidKobo,
        JSON.stringify(bachsSession.raw),
        paidAt,
      ]
    );

    if (bachsSession.mockMode) {
      triggerReceiptEmailAsync({
        reference,
        status: "SUCCESS",
        academicSession: payload.academicSession,
        studentMatricNo: matricNormalized,
        studentName: payload.studentName,
        studentEmail: payload.studentEmail.toLowerCase(),
        studentLevel: payload.studentLevel,
        associationId: assoc.id,
        associationName: assoc.name,
        associationType: assoc.type,
        duesAmountKobo: breakdown.duesAmountKobo,
        platformFeeKobo: breakdown.platformFeeKobo,
        gatewayFeeKobo: breakdown.gatewayFeeKobo,
        totalPaidKobo: breakdown.totalPaidKobo,
        paidAt,
      });
    }

    const response: CheckoutInitializeResponse = {
      reference,
      checkoutUrl: bachsSession.checkoutUrl,
      breakdown,
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/payments/callback?reference=<ref>
 * Server-side payment callback status check. Never trusts redirect query flags;
 * checks PostgreSQL and optionally confirms a PENDING session directly with Bachs.
 */
router.get("/payments/callback", async (req, res, next) => {
  try {
    const reference =
      typeof req.query.reference === "string"
        ? req.query.reference.trim()
        : typeof req.query.trxref === "string"
        ? req.query.trxref.trim()
        : "";

    if (!reference) {
      throw new HttpError(400, "Query parameter 'reference' is required");
    }

    let tx = await findTransactionByReference(reference);
    if (!tx) {
      res.status(404).json({ found: false, status: "NOT_FOUND", transaction: null });
      return;
    }

    // If still pending and backed by a live Bachs checkout session, verify server-side.
    if (tx.status === "PENDING" && tx.bachsCheckoutId) {
      const remote = await retrieveCheckoutSession(tx.bachsCheckoutId);
      if (remote) {
        const remoteStatus = (remote.payment_status || remote.status || "").toLowerCase();
        const remoteCurrency = (remote.currency || "").toUpperCase();
        const remoteAmountKobo = decimalStringToKobo(remote.amount);

        if (
          (remoteStatus === "paid" || remoteStatus === "succeeded") &&
          remoteCurrency === "NGN" &&
          remoteAmountKobo !== null &&
          remoteAmountKobo === BigInt(tx.totalPaidKobo)
        ) {
          const updated = await pool.query(
            `
            UPDATE transactions
            SET status = 'SUCCESS',
                paid_at = COALESCE(paid_at, NOW()),
                gateway_response = $2::jsonb,
                updated_at = NOW()
            WHERE reference = $1 AND status <> 'SUCCESS'
            RETURNING paid_at
            `,
            [tx.reference, JSON.stringify(remote)]
          );
          tx = await findTransactionByReference(tx.reference);
          if (tx && (updated.rowCount ?? 0) > 0) {
            const { bachsCheckoutId: _omit, ...publicTx } = tx;
            triggerReceiptEmailAsync(publicTx);
          }
        } else if (remoteStatus === "expired") {
          await pool.query(
            `
            UPDATE transactions
            SET status = 'FAILED',
                gateway_response = $2::jsonb,
                updated_at = NOW()
            WHERE reference = $1 AND status = 'PENDING'
            `,
            [tx.reference, JSON.stringify(remote)]
          );
          tx = await findTransactionByReference(tx.reference);
        }
      }
    }

    if (!tx) {
      res.status(404).json({ found: false, status: "NOT_FOUND", transaction: null });
      return;
    }

    const { bachsCheckoutId: _omit, ...publicTx } = tx;
    res.status(200).json({
      found: true,
      status: publicTx.status,
      transaction: publicTx,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/verify?query=<reference_or_matric>
 * Public receipt verification lookup by reference ID or student matric number.
 */
router.get("/verify", async (req, res, next) => {
  try {
    const query =
      typeof req.query.query === "string"
        ? req.query.query
        : typeof req.query.ref === "string"
        ? req.query.ref
        : "";

    if (!query.trim()) {
      const emptyResponse: VerifyResponse = { found: false, transaction: null };
      res.status(200).json(emptyResponse);
      return;
    }

    const transaction = await findTransactionByReferenceOrMatric(query);
    const response: VerifyResponse = {
      found: Boolean(transaction),
      transaction,
    };
    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/receipts/:reference/download
 * Streams an official QR-coded PDF receipt for a verified SUCCESS transaction.
 */
router.get("/receipts/:reference/download", async (req, res, next) => {
  try {
    const reference = req.params.reference.trim();
    if (!reference) {
      throw new HttpError(400, "Receipt reference is required");
    }

    const tx = await findTransactionByReference(reference);
    if (!tx) {
      throw new HttpError(404, "Receipt not found");
    }
    if (tx.status !== "SUCCESS") {
      throw new HttpError(400, "Official PDF receipts are only available for verified SUCCESS payments");
    }

    const { bachsCheckoutId: _omit, ...publicTx } = tx;
    const pdfBuffer = await generateReceiptPdfBuffer(publicTx);
    const safeFilename = publicTx.reference.replace(/[^A-Za-z0-9-_]/g, "");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="EduPay-Receipt-${safeFilename}.pdf"`
    );
    res.setHeader("Content-Length", String(pdfBuffer.length));
    res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

export default router;
