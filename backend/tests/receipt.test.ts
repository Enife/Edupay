import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateReceiptPdfBuffer } from "../src/services/receipt";

describe("generateReceiptPdfBuffer", () => {
  it("generates a valid QR-coded PDF receipt buffer", async () => {
    const pdf = await generateReceiptPdfBuffer({
      reference: "EDP-2026-8F3A19C2",
      status: "SUCCESS",
      academicSession: "2026/2027",
      studentMatricNo: "2345",
      studentName: "Amina Bello",
      studentEmail: "amina.bello@university.edu.ng",
      studentLevel: "200L",
      associationId: "assoc-nacoss-001",
      associationName: "NACOSS — Dept. of Computer Science",
      associationType: "DEPARTMENT",
      duesAmountKobo: 500_000,
      platformFeeKobo: 20_000,
      gatewayFeeKobo: 7_919,
      totalPaidKobo: 527_919,
      paidAt: "2026-12-22T11:42:00.000Z",
    });

    assert.ok(Buffer.isBuffer(pdf));
    assert.ok(pdf.length > 2_000, "PDF with embedded QR code should be substantial");
    assert.equal(pdf.subarray(0, 5).toString("ascii"), "%PDF-");
  });
});
