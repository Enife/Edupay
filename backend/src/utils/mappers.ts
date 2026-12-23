import type {
  Association,
  AssociationType,
  LevelDue,
  PublicAssociation,
  StudentLevel,
  TransactionRecord,
  TransactionStatus,
} from "../types/edupay";

export const STUDENT_LEVEL_ORDER: StudentLevel[] = ["100L", "200L", "300L", "400L", "500L"];

export interface LevelDueRow {
  association_id: string;
  level: StudentLevel;
  dues_amount_kobo: string | number;
}

export interface AssociationRow {
  id: string;
  name: string;
  type: AssociationType;
  dues_amount_kobo: string | number;
  platform_fee_kobo: string | number;
  academic_session: string;
  bank_code: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  bachs_account_id: string;
  is_active: boolean;
}

export interface TransactionJoinRow {
  reference: string;
  bachs_checkout_id?: string | null;
  status: TransactionStatus;
  institution_name?: string | null;
  academic_session: string;
  student_matric_no: string;
  student_name: string;
  student_email: string;
  student_level: StudentLevel;
  association_id: string;
  association_name: string;
  association_type: AssociationType;
  dues_amount_kobo: string | number;
  platform_fee_kobo: string | number;
  gateway_fee_kobo: string | number;
  total_paid_kobo: string | number;
  paid_at: Date | string | null;
}

export function pgBigIntToNumber(value: string | number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(num)) {
    throw new RangeError(`BIGINT value ${value} cannot be safely represented as JS integer`);
  }
  return num;
}

export function sortLevelDues(levelDues: LevelDue[]): LevelDue[] {
  return [...levelDues].sort(
    (a, b) => STUDENT_LEVEL_ORDER.indexOf(a.level) - STUDENT_LEVEL_ORDER.indexOf(b.level)
  );
}

export function groupLevelDuesByAssociation(rows: LevelDueRow[]): Map<string, LevelDue[]> {
  const map = new Map<string, LevelDue[]>();
  for (const row of rows) {
    const list = map.get(row.association_id) ?? [];
    list.push({
      level: row.level,
      duesAmountKobo: pgBigIntToNumber(row.dues_amount_kobo),
    });
    map.set(row.association_id, list);
  }
  for (const [id, list] of map.entries()) {
    map.set(id, sortLevelDues(list));
  }
  return map;
}

export function mapPublicAssociation(
  row: AssociationRow,
  levelDues?: LevelDue[]
): PublicAssociation {
  const fallbackDues = pgBigIntToNumber(row.dues_amount_kobo);
  const resolvedLevelDues =
    levelDues && levelDues.length > 0
      ? sortLevelDues(levelDues)
      : [{ level: "100L" as StudentLevel, duesAmountKobo: fallbackDues }];
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    duesAmountKobo: resolvedLevelDues[0].duesAmountKobo,
    platformFeeKobo: pgBigIntToNumber(row.platform_fee_kobo),
    academicSession: row.academic_session,
    isActive: row.is_active,
    levelDues: resolvedLevelDues,
  };
}

export function mapAdminAssociation(
  row: AssociationRow,
  levelDues?: LevelDue[]
): Association {
  const fallbackDues = pgBigIntToNumber(row.dues_amount_kobo);
  const resolvedLevelDues =
    levelDues && levelDues.length > 0
      ? sortLevelDues(levelDues)
      : [{ level: "100L" as StudentLevel, duesAmountKobo: fallbackDues }];
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    duesAmountKobo: resolvedLevelDues[0].duesAmountKobo,
    platformFeeKobo: pgBigIntToNumber(row.platform_fee_kobo),
    academicSession: row.academic_session,
    isActive: row.is_active,
    levelDues: resolvedLevelDues,
    bankCode: row.bank_code,
    bankName: row.bank_name,
    accountNumber: row.account_number,
    accountName: row.account_name,
    subaccountCode: row.bachs_account_id,
  };
}

export function mapTransactionRecord(row: TransactionJoinRow): TransactionRecord {
  return {
    reference: row.reference,
    status: row.status,
    academicSession: row.academic_session,
    studentMatricNo: row.student_matric_no,
    studentName: row.student_name,
    studentEmail: row.student_email,
    studentLevel: row.student_level,
    associationId: row.association_id,
    associationName: row.association_name,
    associationType: row.association_type,
    duesAmountKobo: pgBigIntToNumber(row.dues_amount_kobo),
    platformFeeKobo: pgBigIntToNumber(row.platform_fee_kobo),
    gatewayFeeKobo: pgBigIntToNumber(row.gateway_fee_kobo),
    totalPaidKobo: pgBigIntToNumber(row.total_paid_kobo),
    paidAt: row.paid_at
      ? row.paid_at instanceof Date
        ? row.paid_at.toISOString()
        : new Date(row.paid_at).toISOString()
      : null,
  };
}
