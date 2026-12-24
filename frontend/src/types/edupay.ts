export type AssociationType = "SUG" | "FACULTY" | "DEPARTMENT";

export type StudentLevel = "100L" | "200L" | "300L" | "400L" | "500L";

export type TransactionStatus = "PENDING" | "SUCCESS" | "FAILED";

export type UserRole = "SUPER_ADMIN" | "EXECUTIVE";

export interface LevelDue {
  level: StudentLevel;
  duesAmountKobo: number;
}

export interface Association {
  id: string;
  name: string;
  type: AssociationType;
  duesAmountKobo: number;
  platformFeeKobo: number;
  academicSession: string;
  isActive: boolean;
  levelDues?: LevelDue[];
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  subaccountCode?: string;
  executiveEmail?: string;
}

export interface ExecutiveDuesResponse {
  associationId: string;
  associationName: string;
  platformFeeKobo: number;
  academicSession: string;
  levelDues: LevelDue[];
}

export interface UpdateExecutiveDuesRequest {
  associationId?: string;
  levelDues: LevelDue[];
}

export interface FeeBreakdown {
  duesAmountKobo: number;
  platformFeeKobo: number;
  gatewayFeeKobo: number;
  totalPaidKobo: number;
}

export interface CheckoutInitializeRequest {
  institutionName?: string;
  associationId: string;
  studentMatricNo: string;
  studentName: string;
  studentEmail: string;
  studentLevel: StudentLevel;
  academicSession: string;
}

export interface CheckoutInitializeResponse {
  reference: string;
  checkoutUrl: string;
  breakdown: FeeBreakdown;
}

export interface TransactionRecord {
  reference: string;
  status: TransactionStatus;
  academicSession: string;
  studentMatricNo: string;
  studentName: string;
  studentEmail: string;
  studentLevel: StudentLevel;
  associationId: string;
  associationName: string;
  associationType: AssociationType;
  duesAmountKobo: number;
  platformFeeKobo: number;
  gatewayFeeKobo: number;
  totalPaidKobo: number;
  paidAt: string | null;
}

export interface VerifyResponse {
  found: boolean;
  transaction: TransactionRecord | null;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  associationId?: string;
  associationName?: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface ExecutiveTransactionsResponse {
  summary: {
    totalPaidCount: number;
    totalDuesCollectedKobo: number;
    associationName: string;
    currentSession: string;
  };
  transactions: TransactionRecord[];
}

export interface AdminOverviewResponse {
  stats: {
    totalAssociations: number;
    totalSuccessfulTransactions: number;
    cumulativeVolumeKobo: number;
    starterLimitKobo: number;
    platformRevenueKobo: number;
  };
  associations: Association[];
}

export interface CreateAssociationRequest {
  name: string;
  type: AssociationType;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  duesAmountKobo: number;
  platformFeeKobo: number;
  academicSession: string;
  levelDues?: LevelDue[];
  executiveName?: string;
  executiveEmail?: string;
  executivePassword?: string;
}

export interface UpsertExecutiveRequest {
  name?: string;
  email: string;
  password: string;
}

export interface UpsertExecutiveResponse {
  associationId: string;
  executiveName: string;
  executiveEmail: string;
}
