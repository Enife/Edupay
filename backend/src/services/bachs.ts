import crypto from "crypto";
import { env, isBachsMockMode } from "../config/env";
import { HttpError } from "../middleware/errorHandler";
import { koboToDecimalString } from "../utils/fees";

export interface CreateBachsCheckoutInput {
  reference: string;
  bachsAccountId: string;
  duesAmountKobo: number;
  platformFeeKobo: number;
  totalPaidKobo: number;
  studentName: string;
  studentEmail: string;
  studentMatricNo: string;
  studentLevel: string;
  academicSession: string;
  associationId: string;
  associationName: string;
  institutionName?: string;
}

export interface CreateBachsCheckoutResult {
  checkoutId: string;
  checkoutUrl: string;
  mockMode: boolean;
  raw: Record<string, unknown>;
}

export interface BachsCheckoutDetails {
  id: string;
  status?: string;
  payment_status?: string;
  amount?: string;
  currency?: string;
  reference?: string;
  metadata?: Record<string, string>;
  [key: string]: unknown;
}

export interface SignatureVerificationResult {
  valid: boolean;
  reason?: string;
  timestamp?: number;
}

export interface CreateConnectedAccountInput {
  displayName: string;
  contactEmail: string;
  country?: string;
  idempotencyKey?: string;
}

export interface CreateConnectedAccountResult {
  accountId: string;
  status: string;
  mockMode: boolean;
  raw: Record<string, unknown>;
}

/**
 * Creates a connected account via Bachs Connect (`POST /v1/accounts`).
 * Used when onboarding a campus association on `/admin` so Split Pay settles
 * directly to the association's own Bachs account.
 */
export async function createConnectedAccount(
  input: CreateConnectedAccountInput
): Promise<CreateConnectedAccountResult> {
  if (isBachsMockMode()) {
    const slug = input.displayName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 8);
    const accountId = `acct_mock_${slug || "assoc"}_${crypto.randomBytes(5).toString("hex")}`;
    return {
      accountId,
      status: "active",
      mockMode: true,
      raw: {
        mode: "mock",
        id: accountId,
        display_name: input.displayName,
        contact_email: input.contactEmail,
        country: input.country ?? "NG",
      },
    };
  }

  if (!env.bachsSecretKey) {
    throw new Error("BACHS_SECRET_KEY is required in production.");
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.bachsSecretKey}`,
    "Content-Type": "application/json",
  };
  if (input.idempotencyKey) {
    headers["Idempotency-Key"] = input.idempotencyKey;
  }

  const response = await fetch(`${env.bachsApiBaseUrl}/v1/accounts`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      display_name: input.displayName,
      contact_email: input.contactEmail,
      country: input.country ?? "NG",
    }),
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new HttpError(502, `Bachs API returned non-JSON response (${response.status})`);
  }

  if (!response.ok) {
    const errMsg =
      typeof data.detail === "string"
        ? data.detail
        : typeof data.message === "string"
        ? data.message
        : typeof data.error === "string"
        ? data.error
        : `Bachs connected account creation failed (${response.status})`;
    throw new HttpError(
      response.status === 400 || response.status === 422 ? 400 : 502,
      `Bachs API: ${errMsg}`
    );
  }

  const accountId = typeof data.id === "string" ? data.id : "";
  if (!accountId) {
    throw new HttpError(502, "Bachs API response missing connected account id");
  }

  return {
    accountId,
    status: typeof data.status === "string" ? data.status : "pending",
    mockMode: false,
    raw: data,
  };
}

/**
 * Creates a hosted Bachs Connect & Split Pay checkout session.
 * No manual escrow: dues settle directly to the association's connected
 * Bachs account (`bachsAccountId`) via `splits`, while only the platform fee
 * goes to the main platform account.
 *
 * In development, when BACHS_SECRET_KEY is empty, returns a clean local mock
 * checkout session so the full frontend flow can be tested without live keys.
 */
export async function createCheckoutSession(
  input: CreateBachsCheckoutInput
): Promise<CreateBachsCheckoutResult> {
  if (isBachsMockMode()) {
    const mockCheckoutId = `chk_mock_${crypto.randomBytes(8).toString("hex")}`;
    const checkoutUrl = `${env.frontendUrl}/payment/callback?reference=${encodeURIComponent(
      input.reference
    )}&status=success&mock=1`;
    return {
      checkoutId: mockCheckoutId,
      checkoutUrl,
      mockMode: true,
      raw: {
        mode: "mock",
        reason: "BACHS_SECRET_KEY is empty in non-production environment",
        id: mockCheckoutId,
        reference: input.reference,
        currency: "NGN",
        amount: koboToDecimalString(input.totalPaidKobo),
        platform_fee: koboToDecimalString(input.platformFeeKobo),
        settle_to: "seller",
        splits: [
          {
            account: input.bachsAccountId,
            amount: koboToDecimalString(input.duesAmountKobo),
          },
        ],
      },
    };
  }

  if (!env.bachsSecretKey) {
    throw new Error("BACHS_SECRET_KEY is required in production.");
  }

  const payload = {
    pricing: {
      currency: "NGN",
      amount: koboToDecimalString(input.totalPaidKobo),
    },
    reference: input.reference,
    platform_fee: koboToDecimalString(input.platformFeeKobo),
    settle_to: "seller",
    release: "with_charge",
    splits: [
      {
        account: input.bachsAccountId,
        amount: koboToDecimalString(input.duesAmountKobo),
      },
    ],
    customer: {
      email: input.studentEmail,
      name: input.studentName,
    },
    success_url: `${env.frontendUrl}/payment/callback?reference=${encodeURIComponent(
      input.reference
    )}`,
    cancel_url: `${env.frontendUrl}/payment/callback?reference=${encodeURIComponent(
      input.reference
    )}&status=failed`,
    metadata: {
      reference: input.reference,
      association_id: input.associationId,
      association_name: input.associationName,
      student_matric_no: input.studentMatricNo,
      student_level: input.studentLevel,
      academic_session: input.academicSession,
      institution_name: input.institutionName ?? "",
      dues_amount_kobo: String(input.duesAmountKobo),
      platform_fee_kobo: String(input.platformFeeKobo),
      total_paid_kobo: String(input.totalPaidKobo),
    },
  };

  const response = await fetch(`${env.bachsApiBaseUrl}/v1/checkout-sessions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.bachsSecretKey}`,
      "Content-Type": "application/json",
      "X-Account-Id": input.bachsAccountId,
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Bachs API returned non-JSON response (${response.status})`);
  }

  if (!response.ok) {
    const errMsg =
      typeof data.detail === "string"
        ? data.detail
        : typeof data.message === "string"
        ? data.message
        : typeof data.error === "string"
        ? data.error
        : `Bachs checkout initialization failed (${response.status})`;
    throw new HttpError(response.status === 400 || response.status === 422 ? 400 : 502, `Bachs API: ${errMsg}`);
  }

  const checkoutId =
    typeof data.id === "string"
      ? data.id
      : typeof data.checkout_id === "string"
      ? data.checkout_id
      : "";
  const checkoutUrl =
    typeof data.checkout_url === "string"
      ? data.checkout_url
      : typeof data.url === "string"
      ? data.url
      : "";

  if (!checkoutUrl) {
    throw new Error("Bachs API response missing checkout_url");
  }

  return {
    checkoutId: checkoutId || `chk_${input.reference}`,
    checkoutUrl,
    mockMode: false,
    raw: data,
  };
}

/**
 * Retrieves an existing checkout session from Bachs to double-check status
 * server-side during payment callback polling.
 */
export async function retrieveCheckoutSession(
  checkoutId: string
): Promise<BachsCheckoutDetails | null> {
  if (!env.bachsSecretKey || checkoutId.startsWith("chk_mock_") || checkoutId.startsWith("chk_seed_")) {
    return null;
  }

  const response = await fetch(
    `${env.bachsApiBaseUrl}/v1/checkout-sessions/${encodeURIComponent(checkoutId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.bachsSecretKey}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as BachsCheckoutDetails;
}

/**
 * Verifies the `X-Bachs-Signature-V2` webhook header against the exact raw
 * request body bytes (prior to JSON parsing).
 *
 * Header format: `t={unix_timestamp},v1={hex_hmac_sha256}` (multiple `v1=` allowed
 * during secret rotation). Signed message: `"{timestamp}.{raw_body}"`.
 */
export function verifyBachsWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  secret: string = env.bachsWebhookSecret,
  toleranceSeconds: number = env.bachsWebhookToleranceSeconds,
  nowUnixSeconds: number = Math.floor(Date.now() / 1000)
): SignatureVerificationResult {
  if (!secret) {
    return { valid: false, reason: "Webhook secret is not configured" };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: "Missing X-Bachs-Signature-V2 header" };
  }

  let timestampStr: string | undefined;
  const signatures: string[] = [];

  for (const part of signatureHeader.split(",")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key === "t" && val) {
      timestampStr = val;
    } else if (key === "v1" && val) {
      signatures.push(val.toLowerCase());
    }
  }

  if (!timestampStr || !/^\d+$/.test(timestampStr)) {
    return { valid: false, reason: "Invalid or missing timestamp in signature header" };
  }
  if (signatures.length === 0) {
    return { valid: false, reason: "No v1 signature found in signature header" };
  }

  const timestamp = Number.parseInt(timestampStr, 10);
  if (toleranceSeconds > 0 && Math.abs(nowUnixSeconds - timestamp) > toleranceSeconds) {
    return { valid: false, reason: "Webhook signature timestamp outside tolerance window" };
  }

  const signedPayload = `${timestampStr}.${rawBody.toString("utf8")}`;
  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  for (const sig of signatures) {
    const candidateBuf = Buffer.from(sig, "utf8");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return { valid: true, timestamp };
    }
  }

  return { valid: false, reason: "Signature mismatch" };
}

/**
 * Helper to generate a valid `X-Bachs-Signature-V2` header (useful for tests
 * and local webhook simulation).
 */
export function signBachsWebhookPayload(
  rawBody: Buffer | string,
  secret: string,
  timestampUnixSeconds: number = Math.floor(Date.now() / 1000)
): string {
  const bodyStr = Buffer.isBuffer(rawBody) ? rawBody.toString("utf8") : rawBody;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${timestampUnixSeconds}.${bodyStr}`, "utf8")
    .digest("hex");
  return `t=${timestampUnixSeconds},v1=${sig}`;
}
