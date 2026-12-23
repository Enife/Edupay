import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import { env } from "../config/env";
import type { TransactionRecord } from "../types/edupay";
import { formatCurrencyFromKobo } from "../utils/fees";

function formatReceiptDate(iso: string | null): string {
  const date = iso ? new Date(iso) : new Date();
  return date.toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
  });
}

/**
 * Generates an official QR-coded EduPay PDF receipt as a Buffer.
 * Uses ASCII "NGN " prefix for amounts so built-in PDFKit fonts render cleanly.
 */
export async function generateReceiptPdfBuffer(
  tx: TransactionRecord
): Promise<Buffer> {
  const verifyUrl = `${env.frontendUrl}/verify?query=${encodeURIComponent(tx.reference)}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });
  const qrPngBuffer = Buffer.from(
    qrDataUrl.replace(/^data:image\/png;base64,/, ""),
    "base64"
  );

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      info: {
        Title: `EduPay Receipt - ${tx.reference}`,
        Author: "EduPay Nigeria",
        Subject: `Official Dues Payment Receipt (${tx.academicSession})`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;

    // Top accent bar
    doc.rect(0, 0, doc.page.width, 10).fill("#059669");

    // Brand header
    doc
      .fillColor("#059669")
      .font("Helvetica-Bold")
      .fontSize(24)
      .text("EduPay", leftX, 46);

    doc
      .fillColor("#475569")
      .font("Helvetica")
      .fontSize(10)
      .text("University Student Dues Collection Platform", leftX, 74);

    // Status pill
    const pillText = tx.status === "SUCCESS" ? "VERIFIED PAID" : tx.status;
    const pillColor = tx.status === "SUCCESS" ? "#059669" : "#B91C1C";
    const pillBg = tx.status === "SUCCESS" ? "#ECFDF5" : "#FEF2F2";
    const pillWidth = 128;
    const pillX = leftX + pageWidth - pillWidth;

    doc.roundedRect(pillX, 48, pillWidth, 28, 14).fill(pillBg);
    doc
      .fillColor(pillColor)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(pillText, pillX, 57, { width: pillWidth, align: "center" });

    // Divider
    doc
      .moveTo(leftX, 102)
      .lineTo(leftX + pageWidth, 102)
      .lineWidth(1)
      .strokeColor("#E2E8F0")
      .stroke();

    // Title + QR code block
    doc
      .fillColor("#0F172A")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text("Official Dues Clearance Receipt", leftX, 122);

    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(10)
      .text("Reference ID", leftX, 158);
    doc
      .fillColor("#0F172A")
      .font("Courier-Bold")
      .fontSize(14)
      .text(tx.reference, leftX, 174);

    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(10)
      .text("Date & Time (WAT)", leftX, 204);
    doc
      .fillColor("#0F172A")
      .font("Helvetica")
      .fontSize(11)
      .text(formatReceiptDate(tx.paidAt), leftX, 220);

    // QR Code on right
    const qrSize = 112;
    const qrX = leftX + pageWidth - qrSize;
    doc
      .roundedRect(qrX - 8, 118, qrSize + 16, qrSize + 28, 8)
      .lineWidth(1)
      .strokeColor("#CBD5E1")
      .stroke();
    doc.image(qrPngBuffer, qrX, 126, { width: qrSize, height: qrSize });
    doc
      .fillColor("#64748B")
      .font("Helvetica")
      .fontSize(8)
      .text("Scan to verify", qrX - 8, 126 + qrSize + 4, {
        width: qrSize + 16,
        align: "center",
      });

    // Student & Association Details Card
    const cardTop = 278;
    const cardHeight = 178;
    doc
      .roundedRect(leftX, cardTop, pageWidth, cardHeight, 8)
      .fill("#F8FAFC")
      .lineWidth(1)
      .strokeColor("#E2E8F0")
      .stroke();

    const details: Array<[string, string]> = [
      ["Student Name", tx.studentName],
      ["Matriculation No", tx.studentMatricNo],
      ["Email Address", tx.studentEmail],
      ["Level", tx.studentLevel],
      ["Association", tx.associationName],
      ["Association Type", tx.associationType],
      ["Academic Session", tx.academicSession],
    ];

    let rowY = cardTop + 16;
    for (const [label, value] of details) {
      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(10)
        .text(label, leftX + 20, rowY, { width: 150 });
      doc
        .fillColor("#0F172A")
        .font(label === "Matriculation No" ? "Courier-Bold" : "Helvetica-Bold")
        .fontSize(10)
        .text(value, leftX + 180, rowY, { width: pageWidth - 200 });
      rowY += 22;
    }

    // Fee Breakdown Table
    const feesTop = 482;
    doc
      .fillColor("#0F172A")
      .font("Helvetica-Bold")
      .fontSize(13)
      .text("Payment Breakdown", leftX, feesTop);

    const feeRows: Array<[string, string, boolean?]> = [
      ["Base Association Dues (direct settlement)", formatCurrencyFromKobo(tx.duesAmountKobo)],
      ["EduPay Platform Service Fee", formatCurrencyFromKobo(tx.platformFeeKobo)],
      ["Payment Processing Fee (Bachs)", formatCurrencyFromKobo(tx.gatewayFeeKobo)],
      ["Total Paid", formatCurrencyFromKobo(tx.totalPaidKobo), true],
    ];

    let feeY = feesTop + 28;
    for (const [label, amount, isTotal] of feeRows) {
      if (isTotal) {
        doc
          .moveTo(leftX, feeY - 6)
          .lineTo(leftX + pageWidth, feeY - 6)
          .lineWidth(1)
          .strokeColor("#CBD5E1")
          .stroke();
        doc.rect(leftX, feeY, pageWidth, 34).fill("#ECFDF5");
        doc
          .fillColor("#0F172A")
          .font("Helvetica-Bold")
          .fontSize(12)
          .text(label, leftX + 16, feeY + 10, { width: pageWidth - 180 });
        doc
          .fillColor("#059669")
          .font("Helvetica-Bold")
          .fontSize(13)
          .text(amount, leftX + pageWidth - 170, feeY + 9, {
            width: 154,
            align: "right",
          });
        feeY += 46;
      } else {
        doc
          .fillColor("#334155")
          .font("Helvetica")
          .fontSize(10.5)
          .text(label, leftX + 16, feeY, { width: pageWidth - 180 });
        doc
          .fillColor("#0F172A")
          .font("Courier-Bold")
          .fontSize(10.5)
          .text(amount, leftX + pageWidth - 170, feeY, {
            width: 154,
            align: "right",
          });
        feeY += 26;
      }
    }

    // Verification footer
    const footerY = 700;
    doc
      .moveTo(leftX, footerY)
      .lineTo(leftX + pageWidth, footerY)
      .lineWidth(1)
      .strokeColor("#E2E8F0")
      .stroke();

    doc
      .fillColor("#475569")
      .font("Helvetica")
      .fontSize(9)
      .text(
        "This receipt was settled directly via Bachs Connect & Split Pay. No manual escrow is held by EduPay.",
        leftX,
        footerY + 14,
        { width: pageWidth, align: "center" }
      );
    doc
      .fillColor("#059669")
      .font("Helvetica")
      .fontSize(9)
      .text(`Verify online: ${verifyUrl}`, leftX, footerY + 30, {
        width: pageWidth,
        align: "center",
        link: verifyUrl,
      });

    doc.end();
  });
}

/**
 * Sends the receipt email with PDF attachment via Resend or Nodemailer SMTP.
 * When neither is configured, logs a clean console stub so local dev/tests succeed.
 */
export async function sendReceiptEmail(tx: TransactionRecord): Promise<void> {
  const pdfBuffer = await generateReceiptPdfBuffer(tx);
  const verifyUrl = `${env.frontendUrl}/verify?query=${encodeURIComponent(tx.reference)}`;
  const subject = `EduPay Payment Receipt — ${tx.associationName} (${tx.reference})`;
  const textBody = [
    `Hello ${tx.studentName},`,
    "",
    `Your dues payment for ${tx.associationName} (${tx.academicSession}) has been verified.`,
    `Reference: ${tx.reference}`,
    `Matric No: ${tx.studentMatricNo}`,
    `Total Paid: ${formatCurrencyFromKobo(tx.totalPaidKobo)}`,
    "",
    `Your official QR-coded PDF receipt is attached.`,
    `Verify online anytime: ${verifyUrl}`,
    "",
    "EduPay Nigeria",
  ].join("\n");

  if (env.resendApiKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [tx.studentEmail],
        subject,
        text: textBody,
        attachments: [
          {
            filename: `EduPay-Receipt-${tx.reference}.pdf`,
            content: pdfBuffer.toString("base64"),
          },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Resend email delivery failed (${res.status}): ${errBody}`);
    }
    return;
  }

  if (env.smtpHost) {
    const transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
    });

    await transporter.sendMail({
      from: env.emailFrom,
      to: tx.studentEmail,
      subject,
      text: textBody,
      attachments: [
        {
          filename: `EduPay-Receipt-${tx.reference}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });
    return;
  }

  console.log(
    `[email-stub] Receipt email queued for ${tx.studentEmail} | ref=${tx.reference} | pdfBytes=${pdfBuffer.length}`
  );
}

/**
 * Fire-and-forget wrapper called asynchronously after webhook SUCCESS.
 */
export function triggerReceiptEmailAsync(tx: TransactionRecord): void {
  setImmediate(() => {
    sendReceiptEmail(tx).catch((err) => {
      console.error(`[email] Failed to send receipt for ${tx.reference}:`, err);
    });
  });
}
