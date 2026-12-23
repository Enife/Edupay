import "dotenv/config";
import bcrypt from "bcrypt";
import { closePool, pool } from "./pool";
import { calculateFeeBreakdown } from "../utils/fees";

const SEED_ASSOCIATIONS = [
  {
    id: "assoc-nacoss-001",
    name: "NACOSS — Dept. of Computer Science",
    type: "DEPARTMENT",
    duesAmountKobo: 350000,
    platformFeeKobo: 20000,
    academicSession: "2026/2027",
    isActive: true,
    bankCode: "057",
    bankName: "Zenith Bank",
    accountNumber: "1018472930",
    accountName: "NACOSS UNILAG CHAPTER",
    bachsAccountId: "acct_ELIlSC3rzNfkfbA4",
    levelDues: [
      { level: "100L", duesAmountKobo: 350000 },
      { level: "200L", duesAmountKobo: 300000 },
      { level: "300L", duesAmountKobo: 250000 },
      { level: "400L", duesAmountKobo: 200000 },
    ],
  },
  {
    id: "assoc-nuesa-002",
    name: "NUESA — Faculty of Engineering",
    type: "FACULTY",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    academicSession: "2026/2027",
    isActive: true,
    bankCode: "044",
    bankName: "Access Bank",
    accountNumber: "0049281754",
    accountName: "NUESA FACULTY DUES",
    bachsAccountId: "acct_WHZplYBkveQhoue6",
    levelDues: [
      { level: "100L", duesAmountKobo: 500000 },
      { level: "200L", duesAmountKobo: 450000 },
      { level: "300L", duesAmountKobo: 400000 },
      { level: "400L", duesAmountKobo: 350000 },
      { level: "500L", duesAmountKobo: 300000 },
    ],
  },
  {
    id: "assoc-lawsa-003",
    name: "LAWSA — Faculty of Law",
    type: "FACULTY",
    duesAmountKobo: 800000,
    platformFeeKobo: 25000,
    academicSession: "2026/2027",
    isActive: true,
    bankCode: "058",
    bankName: "GTBank",
    accountNumber: "0238194651",
    accountName: "LAWSA OFFICIAL ACCOUNT",
    bachsAccountId: "acct_BUvxL8MacSV9HPy3",
    levelDues: [
      { level: "100L", duesAmountKobo: 800000 },
      { level: "200L", duesAmountKobo: 750000 },
      { level: "300L", duesAmountKobo: 700000 },
      { level: "400L", duesAmountKobo: 650000 },
      { level: "500L", duesAmountKobo: 600000 },
    ],
  },
  {
    id: "assoc-sug-004",
    name: "SUG — Main Campus",
    type: "SUG",
    duesAmountKobo: 250000,
    platformFeeKobo: 15000,
    academicSession: "2026/2027",
    isActive: true,
    bankCode: "011",
    bankName: "First Bank",
    accountNumber: "2039481726",
    accountName: "STUDENTS UNION GOVERNMENT",
    bachsAccountId: "acct_wdXcVbDM9s01Ox3X",
    levelDues: [
      { level: "100L", duesAmountKobo: 250000 },
      { level: "200L", duesAmountKobo: 250000 },
      { level: "300L", duesAmountKobo: 250000 },
      { level: "400L", duesAmountKobo: 250000 },
      { level: "500L", duesAmountKobo: 250000 },
    ],
  },
] as const;

const SEED_TRANSACTIONS = [
  {
    reference: "EDP-2026-8F3A19C2",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "2345",
    studentName: "Amina Bello",
    studentEmail: "amina.bello@university.edu.ng",
    studentLevel: "200L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-22T11:42:00.000Z",
  },
  {
    reference: "EDP-2026-4C91E0B7",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "5432",
    studentName: "Chinedu Okafor",
    studentEmail: "chinedu.okafor@university.edu.ng",
    studentLevel: "400L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-22T09:15:00.000Z",
  },
  {
    reference: "EDP-2026-7A12D5F0",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "1842",
    studentName: "Oluwaseun Adeyemi",
    studentEmail: "seun.adeyemi@university.edu.ng",
    studentLevel: "300L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-21T16:30:00.000Z",
  },
  {
    reference: "EDP-2026-2E68B3A1",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "3109",
    studentName: "Fatima Abdullahi",
    studentEmail: "fatima.abdullahi@university.edu.ng",
    studentLevel: "100L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-21T14:05:00.000Z",
  },
  {
    reference: "EDP-2026-9B04C8D2",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "4021",
    studentName: "Tunde Bakare",
    studentEmail: "tunde.bakare@university.edu.ng",
    studentLevel: "500L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-20T12:18:00.000Z",
  },
  {
    reference: "EDP-2026-1D57F2A9",
    status: "SUCCESS",
    institutionName: "University of Lagos (UNILAG)",
    academicSession: "2026/2027",
    studentMatricNo: "2987",
    studentName: "Ngozi Eze",
    studentEmail: "ngozi.eze@university.edu.ng",
    studentLevel: "300L",
    associationId: "assoc-nacoss-001",
    duesAmountKobo: 500000,
    platformFeeKobo: 20000,
    paidAt: "2026-12-20T10:02:00.000Z",
  },
] as const;

async function seed(): Promise<void> {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL?.trim() || "admin@edupay.ng").toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim() || "ChangeMeAdmin123!";
  const execEmail = (process.env.SEED_EXEC_EMAIL?.trim() || "president@nacoss.edu.ng").toLowerCase();
  const execPassword = process.env.SEED_EXEC_PASSWORD?.trim() || "ChangeMeExec123!";

  const [adminHash, execHash] = await Promise.all([
    bcrypt.hash(adminPassword, 12),
    bcrypt.hash(execPassword, 12),
  ]);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const assoc of SEED_ASSOCIATIONS) {
      await client.query(
        `
        INSERT INTO associations (
          id, name, type, dues_amount_kobo, platform_fee_kobo, academic_session,
          bank_code, bank_name, account_number, account_name, bachs_account_id, is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          type = EXCLUDED.type,
          dues_amount_kobo = EXCLUDED.dues_amount_kobo,
          platform_fee_kobo = EXCLUDED.platform_fee_kobo,
          academic_session = EXCLUDED.academic_session,
          bank_code = EXCLUDED.bank_code,
          bank_name = EXCLUDED.bank_name,
          account_number = EXCLUDED.account_number,
          account_name = EXCLUDED.account_name,
          is_active = EXCLUDED.is_active,
          updated_at = NOW();
        `,
        [
          assoc.id,
          assoc.name,
          assoc.type,
          assoc.duesAmountKobo,
          assoc.platformFeeKobo,
          assoc.academicSession,
          assoc.bankCode,
          assoc.bankName,
          assoc.accountNumber,
          assoc.accountName,
          assoc.bachsAccountId,
          assoc.isActive,
        ]
      );

      await client.query("DELETE FROM association_level_dues WHERE association_id = $1", [
        assoc.id,
      ]);
      for (const item of assoc.levelDues) {
        await client.query(
          `
          INSERT INTO association_level_dues (association_id, level, dues_amount_kobo)
          VALUES ($1, $2, $3)
          `,
          [assoc.id, item.level, item.duesAmountKobo]
        );
      }
    }

    await client.query(
      `
      INSERT INTO users (id, name, email, password_hash, role, association_id, is_active)
      VALUES ($1, $2, $3, $4, 'SUPER_ADMIN', NULL, TRUE)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        password_hash = EXCLUDED.password_hash,
        role = 'SUPER_ADMIN',
        association_id = NULL,
        is_active = TRUE,
        updated_at = NOW();
      `,
      ["usr-admin-01", "Platform Administrator", adminEmail, adminHash]
    );

    await client.query(
      `
      INSERT INTO users (id, name, email, password_hash, role, association_id, is_active)
      VALUES ($1, $2, $3, $4, 'EXECUTIVE', $5, TRUE)
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        password_hash = EXCLUDED.password_hash,
        role = 'EXECUTIVE',
        association_id = EXCLUDED.association_id,
        is_active = TRUE,
        updated_at = NOW();
      `,
      ["usr-exec-01", "Chinedu Okafor", execEmail, execHash, "assoc-nacoss-001"]
    );

    for (const tx of SEED_TRANSACTIONS) {
      const breakdown = calculateFeeBreakdown(tx.duesAmountKobo, tx.platformFeeKobo);
      await client.query(
        `
        INSERT INTO transactions (
          reference, bachs_checkout_id, status, institution_name, academic_session,
          student_matric_no, student_name, student_email, student_level,
          association_id, dues_amount_kobo, platform_fee_kobo, gateway_fee_kobo,
          total_paid_kobo, currency, gateway_response, paid_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'NGN', $15::jsonb, $16)
        ON CONFLICT (reference) DO NOTHING;
        `,
        [
          tx.reference,
          `chk_seed_${tx.reference.toLowerCase()}`,
          tx.status,
          tx.institutionName,
          tx.academicSession,
          tx.studentMatricNo,
          tx.studentName,
          tx.studentEmail,
          tx.studentLevel,
          tx.associationId,
          breakdown.duesAmountKobo,
          breakdown.platformFeeKobo,
          breakdown.gatewayFeeKobo,
          breakdown.totalPaidKobo,
          JSON.stringify({
            source: "seed",
            provider: "bachs",
            currency: "NGN",
          }),
          tx.paidAt,
        ]
      );
    }

    await client.query("COMMIT");
    console.log("[seed] Seeded associations, users, and sample transactions.");
    console.log(`[seed] SUPER_ADMIN login: ${adminEmail}`);
    console.log(`[seed] EXECUTIVE login:   ${execEmail} (assoc-nacoss-001)`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error("[seed] Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
