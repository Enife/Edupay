import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createCheckoutSession,
  signBachsWebhookPayload,
  verifyBachsWebhookSignature,
} from "../src/services/bachs";

describe("verifyBachsWebhookSignature (X-Bachs-Signature-V2)", () => {
  const secret = "whsec_test_secret_123456";
  const now = 1_700_000_000;
  const rawBody = Buffer.from(
    JSON.stringify({
      id: "evt_123",
      type: "collection.succeeded",
      data: { reference: "EDP-2026-8F3A19C2", amount: "5279.19", currency: "NGN" },
    }),
    "utf8"
  );

  it("accepts a valid signature within timestamp tolerance", () => {
    const header = signBachsWebhookPayload(rawBody, secret, now);
    const result = verifyBachsWebhookSignature(rawBody, header, secret, 300, now + 30);
    assert.equal(result.valid, true);
    assert.equal(result.timestamp, now);
  });

  it("supports multiple v1 signatures during secret rotation", () => {
    const valid = signBachsWebhookPayload(rawBody, secret, now).split(",")[1];
    const header = `t=${now},v1=0000deadbeef,${valid}`;
    const result = verifyBachsWebhookSignature(rawBody, header, secret, 300, now);
    assert.equal(result.valid, true);
  });

  it("rejects tampered raw body (whitespace or value change)", () => {
    const header = signBachsWebhookPayload(rawBody, secret, now);
    const tampered = Buffer.from(rawBody.toString("utf8") + " ", "utf8");
    const result = verifyBachsWebhookSignature(tampered, header, secret, 300, now);
    assert.equal(result.valid, false);
    assert.match(result.reason ?? "", /mismatch/i);
  });

  it("rejects stale timestamps outside tolerance window", () => {
    const header = signBachsWebhookPayload(rawBody, secret, now - 600);
    const result = verifyBachsWebhookSignature(rawBody, header, secret, 300, now);
    assert.equal(result.valid, false);
    assert.match(result.reason ?? "", /tolerance/i);
  });

  it("rejects missing header or missing secret", () => {
    assert.equal(verifyBachsWebhookSignature(rawBody, undefined, secret, 300, now).valid, false);
    assert.equal(
      verifyBachsWebhookSignature(rawBody, signBachsWebhookPayload(rawBody, secret, now), "", 300, now)
        .valid,
      false
    );
  });
});

describe("createCheckoutSession dev mock fallback", () => {
  it("returns a clean mock checkout URL when BACHS_SECRET_KEY is empty in dev", async () => {
    const result = await createCheckoutSession({
      reference: "EDP-2026-TEST0001",
      bachsAccountId: "acct_nacoss_test",
      duesAmountKobo: 500_000,
      platformFeeKobo: 20_000,
      totalPaidKobo: 527_919,
      studentName: "Amina Bello",
      studentEmail: "amina@university.edu.ng",
      studentMatricNo: "2345",
      studentLevel: "200L",
      academicSession: "2026/2027",
      associationId: "assoc-nacoss-001",
      associationName: "NACOSS — Dept. of Computer Science",
    });

    assert.equal(result.mockMode, true);
    assert.ok(result.checkoutId.startsWith("chk_mock_"));
    assert.ok(result.checkoutUrl.includes("EDP-2026-TEST0001"));
    assert.deepEqual(result.raw.splits, [
      { account: "acct_nacoss_test", amount: "5000.00" },
    ]);
    assert.equal(result.raw.platform_fee, "200.00");
    assert.equal(result.raw.amount, "5279.19");
    assert.equal(result.raw.currency, "NGN");
  });
});
