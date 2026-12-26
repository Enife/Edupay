import bcrypt from "bcrypt";
import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { pool } from "../db/pool";
import { requireAuth, requireRole } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { createConnectedAccount } from "../services/bachs";
import type { AdminOverviewResponse } from "../types/edupay";
import {
  groupLevelDuesByAssociation,
  mapAdminAssociation,
  pgBigIntToNumber,
  sortLevelDues,
  STUDENT_LEVEL_ORDER,
  type AssociationRow,
  type LevelDueRow,
} from "../utils/mappers";

const router = Router();

// Strictly SUPER_ADMIN only
router.use(requireAuth, requireRole("SUPER_ADMIN"));

const levelDueSchema = z.object({
  level: z.enum(["100L", "200L", "300L", "400L", "500L"]),
  duesAmountKobo: z.number().int().positive("duesAmountKobo must be a positive integer"),
});

const createAssociationSchema = z.object({
  name: z.string().trim().min(2, "Association name is required").max(200),
  type: z
    .string()
    .trim()
    .min(2, "Association type is required")
    .max(40, "Association type is too long")
    .transform((v) => v.toUpperCase()),
  bankCode: z.string().trim().min(2, "bankCode is required").max(20),
  bankName: z.string().trim().min(2).max(120).optional(),
  accountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "accountNumber must be a valid 10-digit NUBAN"),
  accountName: z.string().trim().min(2).max(200).optional(),
  contactEmail: z.string().trim().email().optional(),
  bachsAccountId: z.string().trim().min(3).max(120).optional(),
  bachs_account_id: z.string().trim().min(3).max(120).optional(),
  subaccountCode: z.string().trim().min(3).max(120).optional(),
  duesAmountKobo: z.number().int().positive("duesAmountKobo must be a positive integer").optional(),
  levelDues: z
    .array(levelDueSchema)
    .min(1)
    .refine(
      (items) => new Set(items.map((i) => i.level)).size === items.length,
      "Duplicate levels are not allowed"
    )
    .optional(),
  platformFeeKobo: z.number().int().min(0, "platformFeeKobo must be non-negative"),
  academicSession: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "academicSession must match YYYY/YYYY format"),
  executiveName: z.string().trim().min(2).max(120).optional(),
  executiveEmail: z.string().trim().email("executiveEmail must be valid").optional(),
  executivePassword: z
    .string()
    .min(6, "executivePassword must be at least 6 characters")
    .max(128)
    .optional(),
}).refine(
  (data) =>
    (!data.executiveEmail && !data.executivePassword) ||
    (Boolean(data.executiveEmail) && Boolean(data.executivePassword)),
  { message: "Provide both executiveEmail and executivePassword" }
);

const upsertExecutiveSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email("Valid executive email is required"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

const updateAssociationSchema = z.object({
  isActive: z.boolean().optional(),
  duesAmountKobo: z.number().int().positive().optional(),
  platformFeeKobo: z.number().int().min(0).optional(),
  academicSession: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/)
    .optional(),
  bachsAccountId: z.string().trim().min(3).max(120).optional(),
  bachs_account_id: z.string().trim().min(3).max(120).optional(),
});

const BANK_NAMES: Record<string, string> = {
  "057": "Zenith Bank",
  "044": "Access Bank",
  "058": "GTBank",
  "011": "First Bank",
  "033": "UBA",
};

/**
 * GET /api/admin/overview
 * Live PostgreSQL platform metrics & associations (including bachs_account_id mapped to subaccountCode).
 */
router.get("/overview", async (_req, res, next) => {
  try {
    const [assocRes, duesRes, statsRes] = await Promise.all([
      pool.query<AssociationRow>(
        `
        SELECT
          id, name, type, dues_amount_kobo, platform_fee_kobo,
          academic_session, bank_code, bank_name, account_number,
          account_name, bachs_account_id, is_active
        FROM associations
        ORDER BY created_at DESC
        `
      ),
      pool.query<LevelDueRow>(
        `
        SELECT association_id, level, dues_amount_kobo
        FROM association_level_dues
        `
      ),
      pool.query<{
        total_successful: string;
        cumulative_volume_kobo: string;
        platform_revenue_kobo: string;
      }>(
        `
        SELECT
          COUNT(*)::TEXT AS total_successful,
          COALESCE(SUM(dues_amount_kobo), 0)::TEXT AS cumulative_volume_kobo,
          COALESCE(SUM(platform_fee_kobo), 0)::TEXT AS platform_revenue_kobo
        FROM transactions
        WHERE status = 'SUCCESS'
        `
      ),
    ]);

    const execRes = await pool.query<{ association_id: string; email: string }>(
      `
      SELECT DISTINCT ON (association_id) association_id, email
      FROM users
      WHERE role = 'EXECUTIVE' AND is_active = TRUE AND association_id IS NOT NULL
      ORDER BY association_id, created_at DESC
      `
    );
    const execEmailByAssoc = new Map<string, string>(
      execRes.rows.map((row) => [row.association_id, row.email])
    );

    const levelDuesMap = groupLevelDuesByAssociation(duesRes.rows);
    const associations = assocRes.rows.map((row) => ({
      ...mapAdminAssociation(row, levelDuesMap.get(row.id)),
      executiveEmail: execEmailByAssoc.get(row.id),
    }));
    const statsRow = statsRes.rows[0];

    const response: AdminOverviewResponse = {
      stats: {
        totalAssociations: associations.filter((a) => a.isActive).length,
        totalSuccessfulTransactions: Number.parseInt(statsRow?.total_successful ?? "0", 10),
        cumulativeVolumeKobo: pgBigIntToNumber(statsRow?.cumulative_volume_kobo ?? "0"),
        starterLimitKobo: pgBigIntToNumber(env.starterLimitKobo.toString()),
        platformRevenueKobo: pgBigIntToNumber(statsRow?.platform_revenue_kobo ?? "0"),
      },
      associations,
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/associations
 * Onboards an association with a connected Bachs account ID (`bachs_account_id`)
 * for direct Split Pay settlement.
 */
router.post("/associations", async (req, res, next) => {
  try {
    const payload = createAssociationSchema.parse(req.body);
    const slug = payload.name
      .split("—")[0]
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24);
    const shortId = crypto.randomBytes(3).toString("hex");
    const id = `assoc-${slug || "unit"}-${shortId}`;

    const bankName = payload.bankName || BANK_NAMES[payload.bankCode] || `Bank (${payload.bankCode})`;
    const accountName =
      payload.accountName ||
      `${payload.name.split("—")[0].trim().toUpperCase()} ACCOUNT`;

    const explicitBachsAccountId =
      payload.bachsAccountId ||
      payload.bachs_account_id ||
      payload.subaccountCode;

    let bachsAccountId = explicitBachsAccountId;
    if (!bachsAccountId) {
      const contactEmail =
        payload.contactEmail ||
        `treasurer@${slug.replace(/[^a-z0-9]/g, "") || "association"}.edu.ng`;
      const createdAccount = await createConnectedAccount({
        displayName: payload.name,
        contactEmail,
        country: "NG",
        idempotencyKey: `edupay-${id}`,
      });
      bachsAccountId = createdAccount.accountId;
    }

    const defaultLevels =
      payload.type === "DEPARTMENT"
        ? STUDENT_LEVEL_ORDER.slice(0, 4)
        : STUDENT_LEVEL_ORDER;
    const resolvedLevelDues = payload.levelDues
      ? sortLevelDues(payload.levelDues)
      : defaultLevels.map((level) => ({
          level,
          duesAmountKobo: payload.duesAmountKobo ?? 300000,
        }));

    if (!payload.levelDues && !payload.duesAmountKobo) {
      throw new HttpError(400, "Provide either levelDues or duesAmountKobo");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const result = await client.query<AssociationRow>(
        `
        INSERT INTO associations (
          id, name, type, dues_amount_kobo, platform_fee_kobo, academic_session,
          bank_code, bank_name, account_number, account_name, bachs_account_id, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE)
        RETURNING
          id, name, type, dues_amount_kobo, platform_fee_kobo,
          academic_session, bank_code, bank_name, account_number,
          account_name, bachs_account_id, is_active
        `,
        [
          id,
          payload.name,
          payload.type,
          resolvedLevelDues[0].duesAmountKobo,
          payload.platformFeeKobo,
          payload.academicSession,
          payload.bankCode,
          bankName,
          payload.accountNumber,
          accountName,
          bachsAccountId,
        ]
      );

      for (const item of resolvedLevelDues) {
        await client.query(
          `
          INSERT INTO association_level_dues (association_id, level, dues_amount_kobo)
          VALUES ($1, $2, $3)
          `,
          [id, item.level, item.duesAmountKobo]
        );
      }

      let createdExecEmail: string | undefined;
      if (payload.executiveEmail && payload.executivePassword) {
        const normalizedEmail = payload.executiveEmail.toLowerCase();
        const existingUser = await client.query<{ id: string }>(
          "SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1",
          [normalizedEmail]
        );
        if (existingUser.rows.length > 0) {
          throw new HttpError(409, "An account with this executive email already exists");
        }

        const execHash = await bcrypt.hash(payload.executivePassword, 12);
        const execId = `usr-exec-${crypto.randomBytes(4).toString("hex")}`;
        const execName =
          payload.executiveName ||
          `${payload.name.split("—")[0].trim()} Executive`;

        await client.query(
          `
          INSERT INTO users (id, name, email, password_hash, role, association_id, is_active)
          VALUES ($1, $2, $3, $4, 'EXECUTIVE', $5, TRUE)
          `,
          [execId, execName, normalizedEmail, execHash, id]
        );
        createdExecEmail = normalizedEmail;
      }

      await client.query("COMMIT");
      res.status(201).json({
        ...mapAdminAssociation(result.rows[0], resolvedLevelDues),
        executiveEmail: createdExecEmail,
      });
    } catch (err) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/admin/associations/:id
 * Toggle active status or update fee/session/bachs_account_id configuration.
 */
router.patch("/associations/:id", async (req, res, next) => {
  try {
    const associationId = req.params.id.trim();
    const payload = updateAssociationSchema.parse(req.body);

    const setClauses: string[] = [];
    const params: unknown[] = [];

    if (payload.isActive !== undefined) {
      params.push(payload.isActive);
      setClauses.push(`is_active = $${params.length}`);
    }
    if (payload.duesAmountKobo !== undefined) {
      params.push(payload.duesAmountKobo);
      setClauses.push(`dues_amount_kobo = $${params.length}`);
    }
    if (payload.platformFeeKobo !== undefined) {
      params.push(payload.platformFeeKobo);
      setClauses.push(`platform_fee_kobo = $${params.length}`);
    }
    if (payload.academicSession !== undefined) {
      params.push(payload.academicSession);
      setClauses.push(`academic_session = $${params.length}`);
    }
    const nextBachsAccountId = payload.bachsAccountId || payload.bachs_account_id;
    if (nextBachsAccountId !== undefined) {
      params.push(nextBachsAccountId);
      setClauses.push(`bachs_account_id = $${params.length}`);
    }

    if (setClauses.length === 0) {
      throw new HttpError(400, "No valid fields provided for update");
    }

    params.push(associationId);
    const result = await pool.query<AssociationRow>(
      `
      UPDATE associations
      SET ${setClauses.join(", ")}, updated_at = NOW()
      WHERE id = $${params.length}
      RETURNING
        id, name, type, dues_amount_kobo, platform_fee_kobo,
        academic_session, bank_code, bank_name, account_number,
        account_name, bachs_account_id, is_active
      `,
      params
    );

    const updated = result.rows[0];
    if (!updated) {
      throw new HttpError(404, "Association not found");
    }

    const duesRes = await pool.query<LevelDueRow>(
      `
      SELECT association_id, level, dues_amount_kobo
      FROM association_level_dues
      WHERE association_id = $1
      `,
      [associationId]
    );
    const levelDues = sortLevelDues(
      duesRes.rows.map((row) => ({
        level: row.level,
        duesAmountKobo: pgBigIntToNumber(row.dues_amount_kobo),
      }))
    );

    res.status(200).json(mapAdminAssociation(updated, levelDues));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/admin/associations/:id/executive
 * Creates or updates the EXECUTIVE login credentials for an association.
 */
router.post("/associations/:id/executive", async (req, res, next) => {
  try {
    const associationId = req.params.id.trim();
    const payload = upsertExecutiveSchema.parse(req.body);
    const normalizedEmail = payload.email.toLowerCase();

    const assocRes = await pool.query<{ id: string; name: string }>(
      "SELECT id, name FROM associations WHERE id = $1 LIMIT 1",
      [associationId]
    );
    const assoc = assocRes.rows[0];
    if (!assoc) {
      throw new HttpError(404, "Association not found");
    }

    const passwordHash = await bcrypt.hash(payload.password, 12);
    const execName =
      payload.name || `${assoc.name.split("—")[0].trim()} Executive`;

    const existingEmailRes = await pool.query<{
      id: string;
      role: string;
      association_id: string | null;
    }>(
      "SELECT id, role, association_id FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [normalizedEmail]
    );

    const existingByEmail = existingEmailRes.rows[0];
    if (
      existingByEmail &&
      (existingByEmail.role !== "EXECUTIVE" ||
        existingByEmail.association_id !== associationId)
    ) {
      throw new HttpError(409, "Email is already in use by another account");
    }

    if (existingByEmail) {
      await pool.query(
        `
        UPDATE users
        SET name = $1, password_hash = $2, is_active = TRUE, updated_at = NOW()
        WHERE id = $3
        `,
        [execName, passwordHash, existingByEmail.id]
      );
    } else {
      const existingAssocUser = await pool.query<{ id: string }>(
        "SELECT id FROM users WHERE role = 'EXECUTIVE' AND association_id = $1 LIMIT 1",
        [associationId]
      );

      if (existingAssocUser.rows[0]) {
        await pool.query(
          `
          UPDATE users
          SET name = $1, email = $2, password_hash = $3, is_active = TRUE, updated_at = NOW()
          WHERE id = $4
          `,
          [execName, normalizedEmail, passwordHash, existingAssocUser.rows[0].id]
        );
      } else {
        const execId = `usr-exec-${crypto.randomBytes(4).toString("hex")}`;
        await pool.query(
          `
          INSERT INTO users (id, name, email, password_hash, role, association_id, is_active)
          VALUES ($1, $2, $3, $4, 'EXECUTIVE', $5, TRUE)
          `,
          [execId, execName, normalizedEmail, passwordHash, associationId]
        );
      }
    }

    res.status(200).json({
      associationId,
      executiveName: execName,
      executiveEmail: normalizedEmail,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
