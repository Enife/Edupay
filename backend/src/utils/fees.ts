import type { FeeBreakdown } from "../types/edupay";

/**
 * Bachs local NGN processing fee: 1.5% capped at ₦2,000 (200,000 kobo).
 * No ₦100 flat fee.
 *
 * Uses exact integer BigInt ceiling math to avoid floating-point drift:
 *   candidateTotal = ceil(subtotal * 1000 / (1000 - 15))
 *                  = ceil(subtotal * 200 / 197)
 *                  = (subtotal * 200n + 196n) / 197n
 */
export const BACHS_FEE_NUMERATOR = 200n;
export const BACHS_FEE_DENOMINATOR = 197n;
export const BACHS_FEE_CAP_KOBO = 200_000n; // ₦2,000.00

function assertNonNegativeIntegerKobo(value: number, label: string): bigint {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative safe integer in kobo, got: ${value}`);
  }
  return BigInt(value);
}

/**
 * Calculates the exact Bachs local gross-up fee breakdown in integer Kobo.
 * Matches frontend/src/lib/fees.ts (`gateway === "bachs"`).
 */
export function calculateFeeBreakdown(
  duesAmountKobo: number,
  platformFeeKobo: number
): FeeBreakdown {
  const dues = assertNonNegativeIntegerKobo(duesAmountKobo, "duesAmountKobo");
  const platformFee = assertNonNegativeIntegerKobo(platformFeeKobo, "platformFeeKobo");

  if (dues === 0n) {
    return {
      duesAmountKobo: 0,
      platformFeeKobo: Number(platformFee),
      gatewayFeeKobo: 0,
      totalPaidKobo: Number(platformFee),
    };
  }

  const subtotal = dues + platformFee;
  const candidateTotal =
    (subtotal * BACHS_FEE_NUMERATOR + (BACHS_FEE_DENOMINATOR - 1n)) /
    BACHS_FEE_DENOMINATOR;
  const candidateFee = candidateTotal - subtotal;

  const gatewayFee = candidateFee >= BACHS_FEE_CAP_KOBO ? BACHS_FEE_CAP_KOBO : candidateFee;
  const totalPaid = subtotal + gatewayFee;

  if (totalPaid > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError("Calculated totalPaidKobo exceeds Number.MAX_SAFE_INTEGER");
  }

  return {
    duesAmountKobo: Number(dues),
    platformFeeKobo: Number(platformFee),
    gatewayFeeKobo: Number(gatewayFee),
    totalPaidKobo: Number(totalPaid),
  };
}

/**
 * Converts an integer Kobo amount to a 2-decimal major-unit string for Bachs API
 * (e.g., 30000 -> "300.00", 527919 -> "5279.19").
 * Pure string/BigInt formatting — never uses floating-point arithmetic.
 */
export function koboToDecimalString(kobo: number | bigint): string {
  const value = typeof kobo === "bigint" ? kobo : BigInt(Math.trunc(kobo));
  if (typeof kobo === "number" && !Number.isSafeInteger(kobo)) {
    throw new RangeError(`koboToDecimalString requires a safe integer, got: ${kobo}`);
  }
  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const naira = abs / 100n;
  const remainderKobo = abs % 100n;
  const koboPart = remainderKobo.toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${naira.toString()}.${koboPart}`;
}

/**
 * Parses a decimal major-unit string from Bachs webhooks/API (e.g., "5279.19", "500")
 * into exact integer Kobo using pure string/BigInt math.
 * Returns null if the input is malformed or has more than 2 non-zero decimal digits.
 */
export function decimalStringToKobo(raw: string | number | null | undefined): bigint | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(str);
  if (!match) return null;

  const [, sign, wholePart, fracPart = ""] = match;
  if (fracPart.length > 2) {
    const trailing = fracPart.slice(2);
    if (!/^0+$/.test(trailing)) {
      return null;
    }
  }
  const paddedFrac = fracPart.slice(0, 2).padEnd(2, "0");
  const total = BigInt(wholePart) * 100n + BigInt(paddedFrac);
  return sign === "-" ? -total : total;
}

/**
 * Formats integer Kobo as a human-readable currency string using pure integer arithmetic.
 * Defaults to ASCII prefix "NGN " for safe rendering in PDFKit standard fonts.
 */
export function formatCurrencyFromKobo(
  kobo: number | bigint,
  prefix = "NGN "
): string {
  const value = typeof kobo === "bigint" ? kobo : BigInt(kobo);
  const isNegative = value < 0n;
  const abs = isNegative ? -value : value;
  const whole = (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const cents = (abs % 100n).toString().padStart(2, "0");
  return `${isNegative ? "-" : ""}${prefix}${whole}.${cents}`;
}
