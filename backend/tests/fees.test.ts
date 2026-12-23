import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BACHS_FEE_CAP_KOBO,
  calculateFeeBreakdown,
  decimalStringToKobo,
  formatCurrencyFromKobo,
  koboToDecimalString,
} from "../src/utils/fees";

describe("calculateFeeBreakdown (Bachs 1.5% capped at ₦2,000, no ₦100 flat fee)", () => {
  it("handles small amounts without any ₦100 flat fee", () => {
    // ₦500 dues + ₦100 platform fee = ₦600 subtotal (60,000 kobo)
    // ceil(60000 * 200 / 197) = 60914 kobo (₦609.14), fee = 914 kobo (₦9.14)
    const breakdown = calculateFeeBreakdown(50_000, 10_000);
    assert.deepEqual(breakdown, {
      duesAmountKobo: 50_000,
      platformFeeKobo: 10_000,
      gatewayFeeKobo: 914,
      totalPaidKobo: 60_914,
    });
    assert.ok(breakdown.gatewayFeeKobo < 1_000, "No flat ₦100 fee should apply");
  });

  it("handles very small dues (₦100 dues, ₦0 platform fee)", () => {
    // ceil(10000 * 200 / 197) = 10153 kobo, fee = 153 kobo (₦1.53)
    const breakdown = calculateFeeBreakdown(10_000, 0);
    assert.deepEqual(breakdown, {
      duesAmountKobo: 10_000,
      platformFeeKobo: 0,
      gatewayFeeKobo: 153,
      totalPaidKobo: 10_153,
    });
  });

  it("avoids floating-point drift on exact 197 multiples", () => {
    // 19,700 * 200 / 197 = 20,000 exactly
    const breakdown = calculateFeeBreakdown(19_700, 0);
    assert.deepEqual(breakdown, {
      duesAmountKobo: 19_700,
      platformFeeKobo: 0,
      gatewayFeeKobo: 300,
      totalPaidKobo: 20_000,
    });
  });

  it("matches normal association amounts from mock-data.ts", () => {
    // NACOSS: ₦5,000 dues + ₦200 platform fee = 520,000 kobo
    assert.deepEqual(calculateFeeBreakdown(500_000, 20_000), {
      duesAmountKobo: 500_000,
      platformFeeKobo: 20_000,
      gatewayFeeKobo: 7_919,
      totalPaidKobo: 527_919,
    });

    // NUESA: ₦4,500 dues + ₦200 platform fee = 470,000 kobo
    assert.deepEqual(calculateFeeBreakdown(450_000, 20_000), {
      duesAmountKobo: 450_000,
      platformFeeKobo: 20_000,
      gatewayFeeKobo: 7_158,
      totalPaidKobo: 477_158,
    });

    // LAWSA: ₦7,500 dues + ₦250 platform fee = 775,000 kobo
    assert.deepEqual(calculateFeeBreakdown(750_000, 25_000), {
      duesAmountKobo: 750_000,
      platformFeeKobo: 25_000,
      gatewayFeeKobo: 11_803,
      totalPaidKobo: 786_803,
    });

    // SUG: ₦2,500 dues + ₦150 platform fee = 265,000 kobo
    assert.deepEqual(calculateFeeBreakdown(250_000, 15_000), {
      duesAmountKobo: 250_000,
      platformFeeKobo: 15_000,
      gatewayFeeKobo: 4_036,
      totalPaidKobo: 269_036,
    });
  });

  it("applies the exact ₦2,000 (200,000 kobo) fee cap at crossover and above", () => {
    // Just below cap: ₦131,333.00 subtotal (13,133,300 kobo)
    // ceil(13133300 * 200 / 197) = 13,333,300, fee = 200,000 (reaches cap)
    const atCap = calculateFeeBreakdown(13_133_300, 0);
    assert.equal(atCap.gatewayFeeKobo, Number(BACHS_FEE_CAP_KOBO));
    assert.equal(atCap.totalPaidKobo, 13_333_300);

    // Strictly below cap: ₦131,332.00 subtotal (13,133,200 kobo)
    // ceil(13133200 * 200 / 197) = 13,333,198, fee = 199,998 kobo
    const belowCap = calculateFeeBreakdown(13_133_200, 0);
    assert.equal(belowCap.gatewayFeeKobo, 199_998);
    assert.equal(belowCap.totalPaidKobo, 13_333_198);

    // Way above cap: ₦500,000 dues + ₦5,000 platform fee = 50,500,000 kobo
    const wellAboveCap = calculateFeeBreakdown(50_000_000, 500_000);
    assert.deepEqual(wellAboveCap, {
      duesAmountKobo: 50_000_000,
      platformFeeKobo: 500_000,
      gatewayFeeKobo: 200_000,
      totalPaidKobo: 50_700_000,
    });
  });

  it("handles zero dues cleanly and rejects invalid inputs", () => {
    assert.deepEqual(calculateFeeBreakdown(0, 0), {
      duesAmountKobo: 0,
      platformFeeKobo: 0,
      gatewayFeeKobo: 0,
      totalPaidKobo: 0,
    });
    assert.throws(() => calculateFeeBreakdown(-100, 0), RangeError);
    assert.throws(() => calculateFeeBreakdown(100.5, 0), RangeError);
  });
});

describe("koboToDecimalString & decimalStringToKobo", () => {
  it("converts integer kobo to 2-decimal API strings without floats", () => {
    assert.equal(koboToDecimalString(0), "0.00");
    assert.equal(koboToDecimalString(5), "0.05");
    assert.equal(koboToDecimalString(30_000), "300.00");
    assert.equal(koboToDecimalString(527_919), "5279.19");
    assert.equal(koboToDecimalString(200_000n), "2000.00");
  });

  it("parses decimal strings back to exact BigInt kobo", () => {
    assert.equal(decimalStringToKobo("300.00"), 30_000n);
    assert.equal(decimalStringToKobo("5279.19"), 527_919n);
    assert.equal(decimalStringToKobo("500"), 50_000n);
    assert.equal(decimalStringToKobo("500.5"), 50_050n);
    assert.equal(decimalStringToKobo("500.5000"), 50_050n);
    assert.equal(decimalStringToKobo("500.505"), null);
    assert.equal(decimalStringToKobo("abc"), null);
  });

  it("formats currency strings safely for receipts", () => {
    assert.equal(formatCurrencyFromKobo(527_919), "NGN 5,279.19");
    assert.equal(formatCurrencyFromKobo(20_000_000_000n), "NGN 200,000,000.00");
  });
});
