import { pool } from "../db/pool";
import type { TransactionRecord } from "../types/edupay";
import { mapTransactionRecord, type TransactionJoinRow } from "../utils/mappers";

const TRANSACTION_SELECT = `
  SELECT
    t.reference,
    t.bachs_checkout_id,
    t.status,
    t.institution_name,
    t.academic_session,
    t.student_matric_no,
    t.student_name,
    t.student_email,
    t.student_level,
    t.association_id,
    a.name AS association_name,
    a.type AS association_type,
    t.dues_amount_kobo,
    t.platform_fee_kobo,
    t.gateway_fee_kobo,
    t.total_paid_kobo,
    t.paid_at
  FROM transactions t
  INNER JOIN associations a ON a.id = t.association_id
`;

export async function findTransactionByReference(
  reference: string
): Promise<(TransactionRecord & { bachsCheckoutId: string | null }) | null> {
  const result = await pool.query<TransactionJoinRow>(
    `${TRANSACTION_SELECT} WHERE LOWER(t.reference) = LOWER($1) LIMIT 1`,
    [reference.trim()]
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    ...mapTransactionRecord(row),
    bachsCheckoutId: row.bachs_checkout_id ?? null,
  };
}

export async function findTransactionByReferenceOrMatric(
  query: string
): Promise<TransactionRecord | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  // Prefer exact reference match first, then latest SUCCESS match by matric no,
  // then latest record by matric no.
  const result = await pool.query<TransactionJoinRow>(
    `
    ${TRANSACTION_SELECT}
    WHERE LOWER(t.reference) = LOWER($1)
       OR LOWER(t.student_matric_no) = LOWER($1)
    ORDER BY
      (LOWER(t.reference) = LOWER($1)) DESC,
      (t.status = 'SUCCESS') DESC,
      t.paid_at DESC NULLS LAST,
      t.created_at DESC
    LIMIT 1
    `,
    [trimmed]
  );

  const row = result.rows[0];
  return row ? mapTransactionRecord(row) : null;
}

export async function queryFilteredTransactions(filters: {
  associationId?: string;
  level?: string;
  session?: string;
  search?: string;
  statusOnly?: "SUCCESS";
}): Promise<TransactionRecord[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.associationId) {
    params.push(filters.associationId);
    conditions.push(`t.association_id = $${params.length}`);
  }

  if (filters.statusOnly) {
    params.push(filters.statusOnly);
    conditions.push(`t.status = $${params.length}`);
  }

  if (filters.level && filters.level !== "all") {
    params.push(filters.level);
    conditions.push(`t.student_level = $${params.length}`);
  }

  if (filters.session) {
    params.push(filters.session);
    conditions.push(`t.academic_session = $${params.length}`);
  }

  if (filters.search && filters.search.trim()) {
    params.push(`%${filters.search.trim().toLowerCase()}%`);
    const idx = params.length;
    conditions.push(
      `(LOWER(t.student_matric_no) LIKE $${idx} OR LOWER(t.student_name) LIKE $${idx} OR LOWER(t.reference) LIKE $${idx})`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const result = await pool.query<TransactionJoinRow>(
    `${TRANSACTION_SELECT} ${whereClause} ORDER BY t.paid_at DESC NULLS LAST, t.created_at DESC`,
    params
  );

  return result.rows.map(mapTransactionRecord);
}
