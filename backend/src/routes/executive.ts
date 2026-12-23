import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { requireAuth, requireRole } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { queryFilteredTransactions } from "../services/transactions";
import type {
  ExecutiveDuesResponse,
  ExecutiveTransactionsResponse,
} from "../types/edupay";
import { koboToDecimalString } from "../utils/fees";
import { pgBigIntToNumber, sortLevelDues, type LevelDueRow } from "../utils/mappers";

const router = Router();

const updateDuesSchema = z.object({
  associationId: z.string().trim().min(1).optional(),
  levelDues: z
    .array(
      z.object({
        level: z.enum(["100L", "200L", "300L", "400L", "500L"]),
        duesAmountKobo: z
          .number()
          .int()
          .positive("duesAmountKobo must be a positive integer"),
      })
    )
    .min(1, "Select at least one level for your department")
    .refine(
      (items) => new Set(items.map((i) => i.level)).size === items.length,
      "Duplicate levels are not allowed"
    ),
});

// Strictly protected view-only portal for EXECUTIVE or SUPER_ADMIN.
// No bank-detail view or edit endpoints exist here.
router.use(requireAuth, requireRole("EXECUTIVE", "SUPER_ADMIN"));

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

async function resolveExecutiveScope(reqUser: NonNullable<Express.Request["user"]>) {
  if (reqUser.role === "EXECUTIVE") {
    if (!reqUser.associationId) {
      throw new HttpError(403, "Executive account is not assigned to any association");
    }
    const assocRes = await pool.query<{ name: string }>(
      "SELECT name FROM associations WHERE id = $1 LIMIT 1",
      [reqUser.associationId]
    );
    return {
      associationId: reqUser.associationId,
      associationName: assocRes.rows[0]?.name || reqUser.associationName || "Assigned Association",
    };
  }

  return {
    associationId: undefined,
    associationName: "All Associations",
  };
}

/**
 * GET /api/executive/transactions?level=&session=&search=
 */
router.get("/transactions", async (req, res, next) => {
  try {
    const scope = await resolveExecutiveScope(req.user!);
    const level = typeof req.query.level === "string" ? req.query.level.trim() : "";
    const session = typeof req.query.session === "string" ? req.query.session.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const transactions = await queryFilteredTransactions({
      associationId: scope.associationId,
      statusOnly: "SUCCESS",
      level: level && level !== "all" ? level : undefined,
      session: session || undefined,
      search: search || undefined,
    });

    const totalDuesCollectedKobo = transactions.reduce(
      (sum, tx) => sum + tx.duesAmountKobo,
      0
    );

    const response: ExecutiveTransactionsResponse = {
      summary: {
        totalPaidCount: transactions.length,
        totalDuesCollectedKobo,
        associationName: scope.associationName,
        currentSession: session || "2026/2027",
      },
      transactions,
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/executive/export?level=&session=&search=
 * Streams Excel-compatible CSV clearance list.
 */
router.get("/export", async (req, res, next) => {
  try {
    const scope = await resolveExecutiveScope(req.user!);
    const level = typeof req.query.level === "string" ? req.query.level.trim() : "";
    const session = typeof req.query.session === "string" ? req.query.session.trim() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const transactions = await queryFilteredTransactions({
      associationId: scope.associationId,
      statusOnly: "SUCCESS",
      level: level && level !== "all" ? level : undefined,
      session: session || undefined,
      search: search || undefined,
    });

    const headers = [
      "Matric No",
      "Student Name",
      "Level",
      "Reference",
      "Dues Paid (NGN)",
      "Session",
      "Date Paid",
      "Status",
    ];

    const rows = transactions.map((tx) => [
      tx.studentMatricNo,
      tx.studentName,
      tx.studentLevel,
      tx.reference,
      koboToDecimalString(tx.duesAmountKobo),
      tx.academicSession,
      tx.paidAt ? new Date(tx.paidAt).toISOString().slice(0, 10) : "",
      tx.status,
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(","))
        .join("\r\n");

    const safeSession = (session || "export").replace(/[^0-9A-Za-z-]/g, "-");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="edupay-clearance-${safeSession}.csv"`
    );
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/executive/dues
 * Returns the association's configured level list & per-level dues (no bank details).
 */
router.get("/dues", async (req, res, next) => {
  try {
    const requestedAssocId =
      typeof req.query.associationId === "string" ? req.query.associationId.trim() : "";

    let associationId = req.user!.associationId;
    if (req.user!.role === "SUPER_ADMIN" && requestedAssocId) {
      associationId = requestedAssocId;
    }
    if (!associationId) {
      const firstAssoc = await pool.query<{ id: string }>(
        "SELECT id FROM associations ORDER BY name ASC LIMIT 1"
      );
      associationId = firstAssoc.rows[0]?.id;
    }
    if (!associationId) {
      throw new HttpError(404, "No association found");
    }

    const [assocRes, duesRes] = await Promise.all([
      pool.query<{
        id: string;
        name: string;
        platform_fee_kobo: string;
        academic_session: string;
      }>(
        `
        SELECT id, name, platform_fee_kobo, academic_session
        FROM associations
        WHERE id = $1
        LIMIT 1
        `,
        [associationId]
      ),
      pool.query<LevelDueRow>(
        `
        SELECT association_id, level, dues_amount_kobo
        FROM association_level_dues
        WHERE association_id = $1
        `,
        [associationId]
      ),
    ]);

    const assoc = assocRes.rows[0];
    if (!assoc) {
      throw new HttpError(404, "Association not found");
    }

    const levelDues = sortLevelDues(
      duesRes.rows.map((row) => ({
        level: row.level,
        duesAmountKobo: pgBigIntToNumber(row.dues_amount_kobo),
      }))
    );

    const response: ExecutiveDuesResponse = {
      associationId: assoc.id,
      associationName: assoc.name,
      platformFeeKobo: pgBigIntToNumber(assoc.platform_fee_kobo),
      academicSession: assoc.academic_session,
      levelDues,
    };

    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/executive/dues
 * Allows an EXECUTIVE (strictly their own association) or SUPER_ADMIN to configure
 * which levels exist in the department (e.g., 100L-400L or 100L-500L) and set the
 * exact dues amount per level. Does NOT allow editing bank/Bachs payout details.
 */
router.put("/dues", async (req, res, next) => {
  try {
    const payload = updateDuesSchema.parse(req.body);

    let targetAssociationId = req.user!.associationId;
    if (req.user!.role === "SUPER_ADMIN" && payload.associationId) {
      targetAssociationId = payload.associationId;
    }
    if (
      req.user!.role === "EXECUTIVE" &&
      payload.associationId &&
      payload.associationId !== req.user!.associationId
    ) {
      throw new HttpError(403, "You can only update dues for your own association");
    }
    if (!targetAssociationId) {
      throw new HttpError(400, "No association assigned to update");
    }

    const sorted = sortLevelDues(payload.levelDues);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const assocRes = await client.query<{
        id: string;
        name: string;
        platform_fee_kobo: string;
        academic_session: string;
      }>(
        `
        SELECT id, name, platform_fee_kobo, academic_session
        FROM associations
        WHERE id = $1
        LIMIT 1
        `,
        [targetAssociationId]
      );

      const assoc = assocRes.rows[0];
      if (!assoc) {
        await client.query("ROLLBACK");
        throw new HttpError(404, "Association not found");
      }

      await client.query(
        "DELETE FROM association_level_dues WHERE association_id = $1",
        [targetAssociationId]
      );

      for (const item of sorted) {
        await client.query(
          `
          INSERT INTO association_level_dues (association_id, level, dues_amount_kobo)
          VALUES ($1, $2, $3)
          `,
          [targetAssociationId, item.level, item.duesAmountKobo]
        );
      }

      // Keep associations.dues_amount_kobo synced to the first level for compatibility
      await client.query(
        `
        UPDATE associations
        SET dues_amount_kobo = $2, updated_at = NOW()
        WHERE id = $1
        `,
        [targetAssociationId, sorted[0].duesAmountKobo]
      );

      await client.query("COMMIT");

      const response: ExecutiveDuesResponse = {
        associationId: assoc.id,
        associationName: assoc.name,
        platformFeeKobo: pgBigIntToNumber(assoc.platform_fee_kobo),
        academicSession: assoc.academic_session,
        levelDues: sorted,
      };

      res.status(200).json(response);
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

export default router;
