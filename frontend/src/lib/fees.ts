import type { FeeBreakdown } from "@/types/edupay";

export type GatewayMode = "paystack" | "bachs";

export const ACTIVE_GATEWAY: GatewayMode =
  process.env.NEXT_PUBLIC_GATEWAY === "bachs" ? "bachs" : "paystack";

/**
 * Formats an integer Kobo amount as Nigerian Naira (e.g. ₦5,380.71).
 */
export function formatNairaFromKobo(kobo: number): string {
  const naira = kobo / 100;
  return (
    "₦" +
    naira.toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Formats an integer Kobo amount without decimals when whole (e.g. ₦5,000).
 */
export function formatWholeNairaFromKobo(kobo: number): string {
  const naira = kobo / 100;
  return (
    "₦" +
    naira.toLocaleString("en-NG", {
      minimumFractionDigits: kobo % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}

/**
 * Exact gross-up fee calculator matching the backend spec.
 * - Paystack: 1.5% + ₦100 (₦100 waived when total < ₦2,500), capped at ₦2,000.
 * - Bachs: 1.5% capped at ₦2,000.
 */
export function calculateFeeBreakdown(
  duesAmountKobo: number,
  platformFeeKobo: number,
  gateway: GatewayMode = ACTIVE_GATEWAY
): FeeBreakdown {
  const baseDuesNaira = duesAmountKobo / 100;
  const platformFeeNaira = platformFeeKobo / 100;
  const subtotal = baseDuesNaira + platformFeeNaira;

  let totalPaidNaira: number;

  if (gateway === "bachs") {
    const candidate = subtotal / (1 - 0.015);
    const fee = candidate - subtotal;
    totalPaidNaira = fee >= 2000 ? subtotal + 2000 : candidate;
  } else {
    if (subtotal < 2462.5) {
      totalPaidNaira = subtotal / (1 - 0.015);
    } else {
      const candidate = (subtotal + 100) / (1 - 0.015);
      const fee = candidate - subtotal;
      totalPaidNaira = fee >= 2000 ? subtotal + 2000 : candidate;
    }
  }

  const totalPaidKobo = Math.ceil(totalPaidNaira * 100);
  const gatewayFeeKobo = Math.max(0, totalPaidKobo - duesAmountKobo - platformFeeKobo);

  return {
    duesAmountKobo,
    platformFeeKobo,
    gatewayFeeKobo,
    totalPaidKobo,
  };
}
