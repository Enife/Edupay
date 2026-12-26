import { calculateFeeBreakdown } from "@/lib/fees";
import { MOCK_ASSOCIATIONS, MOCK_TRANSACTIONS } from "@/lib/mock-data";
import type {
  AdminOverviewResponse,
  Association,
  AuthUser,
  CheckoutInitializeRequest,
  CheckoutInitializeResponse,
  CreateAssociationRequest,
  ExecutiveDuesResponse,
  ExecutiveTransactionsResponse,
  LoginResponse,
  TransactionRecord,
  UpdateExecutiveDuesRequest,
  UpsertExecutiveRequest,
  UpsertExecutiveResponse,
  VerifyResponse,
} from "@/types/edupay";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";
const USE_MOCK =
  process.env.NEXT_PUBLIC_USE_MOCK === "true" ||
  (process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_USE_MOCK !== "false");

if (process.env.NODE_ENV === "production" && !API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_URL must be set to the deployed backend URL.");
}

const TOKEN_KEY = "edupay_auth_token";
const USER_KEY = "edupay_auth_user";

// Mutable in-memory mock state for interactive local testing
let mockAssociations: Association[] = [...MOCK_ASSOCIATIONS];
let mockTransactions: TransactionRecord[] = [...MOCK_TRANSACTIONS];

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 35000);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal: init?.signal ?? controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "Server took too long to respond (it may be waking up). Please try again."
      );
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let message = `Request failed (${res.status})`;
    try {
      const parsed = JSON.parse(text) as { message?: string; error?: string };
      message = parsed.message || parsed.error || message;
    } catch {
      if (text) message = text;
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export async function fetchActiveAssociations(): Promise<Association[]> {
  if (USE_MOCK) {
    return mockAssociations.filter((a) => a.isActive);
  }
  const data = await apiFetch<{ associations: Association[] }>("/api/associations");
  return data.associations;
}

export async function initializeCheckout(
  payload: CheckoutInitializeRequest
): Promise<CheckoutInitializeResponse> {
  if (USE_MOCK) {
    const assoc =
      mockAssociations.find((a) => a.id === payload.associationId) ?? mockAssociations[0];
    const levelEntry = assoc.levelDues?.find((d) => d.level === payload.studentLevel);
    const duesAmountKobo = levelEntry?.duesAmountKobo ?? assoc.duesAmountKobo;
    const breakdown = calculateFeeBreakdown(duesAmountKobo, assoc.platformFeeKobo);
    const suffix = Math.random().toString(16).slice(2, 10).toUpperCase();
    const reference = `EDP-2026-${suffix}`;

    const newTx: TransactionRecord = {
      reference,
      status: "SUCCESS",
      academicSession: payload.academicSession,
      studentMatricNo: payload.studentMatricNo.trim().toUpperCase(),
      studentName: payload.studentName.trim(),
      studentEmail: payload.studentEmail.trim(),
      studentLevel: payload.studentLevel,
      associationId: assoc.id,
      associationName: assoc.name,
      associationType: assoc.type,
      duesAmountKobo: breakdown.duesAmountKobo,
      platformFeeKobo: breakdown.platformFeeKobo,
      gatewayFeeKobo: breakdown.gatewayFeeKobo,
      totalPaidKobo: breakdown.totalPaidKobo,
      paidAt: new Date().toISOString(),
    };
    mockTransactions = [newTx, ...mockTransactions];

    return {
      reference,
      checkoutUrl: `/payment/callback?reference=${encodeURIComponent(reference)}&status=success`,
      breakdown,
    };
  }

  return apiFetch<CheckoutInitializeResponse>("/api/checkout/initialize", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyReceipt(query: string): Promise<VerifyResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { found: false, transaction: null };
  }

  if (USE_MOCK) {
    const q = trimmed.toLowerCase();
    const match = mockTransactions.find(
      (tx) =>
        tx.reference.toLowerCase() === q ||
        tx.studentMatricNo.toLowerCase() === q
    );
    return { found: Boolean(match), transaction: match ?? null };
  }

  return apiFetch<VerifyResponse>(
    `/api/verify?query=${encodeURIComponent(trimmed)}`
  );
}

export function getReceiptDownloadUrl(reference: string): string {
  if (USE_MOCK) {
    return `/verify?query=${encodeURIComponent(reference)}`;
  }
  return `${API_BASE_URL}/api/receipts/${encodeURIComponent(reference)}/download`;
}

export async function loginPortal(
  email: string,
  password: string,
  preferredRole?: "EXECUTIVE" | "SUPER_ADMIN"
): Promise<LoginResponse> {
  if (USE_MOCK) {
    if (!email.trim() || !password.trim()) {
      throw new Error("Email and password are required.");
    }
    const isAdmin =
      preferredRole === "SUPER_ADMIN" ||
      (!preferredRole && email.toLowerCase().includes("admin"));
    const response: LoginResponse = {
      token: "mock-jwt-token",
      user: isAdmin
        ? {
            id: "usr-admin-01",
            name: "Platform Administrator",
            email: email.trim(),
            role: "SUPER_ADMIN",
          }
        : {
            id: "usr-exec-01",
            name: "NACOSS Executive",
            email: email.trim(),
            role: "EXECUTIVE",
            associationId: "assoc-nacoss-001",
            associationName: "NACOSS — Dept. of Computer Science",
          },
    };
    saveAuthSession(response.token, response.user);
    return response;
  }

  const response = await apiFetch<LoginResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  saveAuthSession(response.token, response.user);
  return response;
}

export async function fetchExecutiveTransactions(params?: {
  level?: string;
  session?: string;
  search?: string;
}): Promise<ExecutiveTransactionsResponse> {
  if (USE_MOCK) {
    const level = params?.level && params.level !== "all" ? params.level : "";
    const session = params?.session || "2026/2027";
    const search = (params?.search || "").trim().toLowerCase();

    const filtered = mockTransactions.filter((tx) => {
      const matchesLevel = !level || tx.studentLevel === level;
      const matchesSession = !session || tx.academicSession === session;
      const matchesSearch =
        !search ||
        tx.studentMatricNo.toLowerCase().includes(search) ||
        tx.studentName.toLowerCase().includes(search) ||
        tx.reference.toLowerCase().includes(search);
      return matchesLevel && matchesSession && matchesSearch;
    });

    const totalDuesCollectedKobo = filtered.reduce(
      (sum, tx) => sum + tx.duesAmountKobo,
      0
    );

    return {
      summary: {
        totalPaidCount: filtered.length,
        totalDuesCollectedKobo,
        associationName: "NACOSS — Dept. of Computer Science",
        currentSession: session,
      },
      transactions: filtered,
    };
  }

  const qs = new URLSearchParams();
  if (params?.level && params.level !== "all") qs.set("level", params.level);
  if (params?.session) qs.set("session", params.session);
  if (params?.search) qs.set("search", params.search);
  return apiFetch<ExecutiveTransactionsResponse>(
    `/api/executive/transactions?${qs.toString()}`
  );
}

export async function fetchExecutiveDues(
  associationId?: string
): Promise<ExecutiveDuesResponse> {
  if (USE_MOCK) {
    const assoc =
      mockAssociations.find((a) => a.id === associationId) ?? mockAssociations[0];
    return {
      associationId: assoc.id,
      associationName: assoc.name,
      platformFeeKobo: assoc.platformFeeKobo,
      academicSession: assoc.academicSession,
      levelDues: assoc.levelDues ?? [
        { level: "100L", duesAmountKobo: assoc.duesAmountKobo },
      ],
    };
  }

  const qs = new URLSearchParams();
  if (associationId) qs.set("associationId", associationId);
  const query = qs.toString();
  return apiFetch<ExecutiveDuesResponse>(
    `/api/executive/dues${query ? `?${query}` : ""}`
  );
}

export async function updateExecutiveDues(
  payload: UpdateExecutiveDuesRequest
): Promise<ExecutiveDuesResponse> {
  if (USE_MOCK) {
    const target =
      mockAssociations.find((a) => a.id === payload.associationId) ?? mockAssociations[0];
    const sorted = [...payload.levelDues].sort((a, b) => a.level.localeCompare(b.level));
    mockAssociations = mockAssociations.map((a) =>
      a.id === target.id
        ? { ...a, levelDues: sorted, duesAmountKobo: sorted[0].duesAmountKobo }
        : a
    );
    return {
      associationId: target.id,
      associationName: target.name,
      platformFeeKobo: target.platformFeeKobo,
      academicSession: target.academicSession,
      levelDues: sorted,
    };
  }

  return apiFetch<ExecutiveDuesResponse>("/api/executive/dues", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function exportExecutiveCsv(
  transactions: TransactionRecord[],
  params?: { level?: string; session?: string; search?: string }
): Promise<void> {
  if (!USE_MOCK && typeof window !== "undefined") {
    const qs = new URLSearchParams();
    if (params?.level && params.level !== "all") qs.set("level", params.level);
    if (params?.session) qs.set("session", params.session);
    if (params?.search) qs.set("search", params.search);
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/api/executive/export?${qs.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`CSV export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `edupay-clearance-${params?.session?.replace("/", "-") ?? "export"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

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
    (tx.duesAmountKobo / 100).toFixed(2),
    tx.academicSession,
    tx.paidAt ? new Date(tx.paidAt).toISOString().slice(0, 10) : "",
    tx.status,
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `edupay-clearance-${params?.session?.replace("/", "-") ?? "export"}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  if (USE_MOCK) {
    return {
      stats: {
        totalAssociations: mockAssociations.filter((a) => a.isActive).length,
        totalSuccessfulTransactions: 318,
        cumulativeVolumeKobo: 159000000, // ₦1,590,000.00
        starterLimitKobo: 2000000000, // ₦20,000,000.00
        platformRevenueKobo: 6360000, // ₦63,600.00
      },
      associations: [...mockAssociations],
    };
  }

  return apiFetch<AdminOverviewResponse>("/api/admin/overview");
}

export async function createAssociation(
  payload: CreateAssociationRequest
): Promise<Association> {
  if (USE_MOCK) {
    const levelDues = payload.levelDues ?? [
      { level: "100L", duesAmountKobo: payload.duesAmountKobo },
      { level: "200L", duesAmountKobo: payload.duesAmountKobo },
      { level: "300L", duesAmountKobo: payload.duesAmountKobo },
      { level: "400L", duesAmountKobo: payload.duesAmountKobo },
    ];
    const newAssoc: Association = {
      id: `assoc-${Date.now()}`,
      name: payload.name.trim(),
      type: payload.type,
      bankCode: payload.bankCode,
      bankName: payload.bankName,
      accountNumber: payload.accountNumber,
      accountName: `${payload.name.split("—")[0].trim().toUpperCase()} ACCOUNT`,
      subaccountCode: `ACCT_${Math.random().toString(36).slice(2, 12)}`,
      duesAmountKobo: levelDues[0].duesAmountKobo,
      platformFeeKobo: payload.platformFeeKobo,
      academicSession: payload.academicSession,
      levelDues,
      isActive: true,
      executiveEmail: payload.executiveEmail?.trim().toLowerCase(),
    };
    mockAssociations = [newAssoc, ...mockAssociations];
    return newAssoc;
  }

  return apiFetch<Association>("/api/admin/associations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function upsertAssociationExecutive(
  associationId: string,
  payload: UpsertExecutiveRequest
): Promise<UpsertExecutiveResponse> {
  if (USE_MOCK) {
    const email = payload.email.trim().toLowerCase();
    mockAssociations = mockAssociations.map((a) =>
      a.id === associationId ? { ...a, executiveEmail: email } : a
    );
    return {
      associationId,
      executiveName: payload.name?.trim() || "Association Executive",
      executiveEmail: email,
    };
  }

  return apiFetch<UpsertExecutiveResponse>(
    `/api/admin/associations/${associationId}/executive`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function toggleAssociationStatus(
  associationId: string,
  isActive: boolean
): Promise<Association> {
  if (USE_MOCK) {
    mockAssociations = mockAssociations.map((a) =>
      a.id === associationId ? { ...a, isActive } : a
    );
    const updated = mockAssociations.find((a) => a.id === associationId);
    if (!updated) throw new Error("Association not found");
    return updated;
  }

  return apiFetch<Association>(`/api/admin/associations/${associationId}`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });
}
