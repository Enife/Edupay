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
  levelDues: LevelDue[];
  bankCode?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  subaccountCode?: string;
  executiveEmail?: string;
}

export interface PublicAssociation {
  id: string;
  name: string;
  type: AssociationType;
  duesAmountKobo: number;
  platformFeeKobo: number;
  academicSession: string;
  isActive: boolean;
  levelDues: LevelDue[];
}

export interface ExecutiveDuesResponse {
  associationId: string;
  associationName: string;
  platformFeeKobo: number;
  academicSession: string;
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

export interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
  name: string;
  associationId?: string;
  associationName?: string;
}
