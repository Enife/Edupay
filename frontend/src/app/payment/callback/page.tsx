"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { QrPreview } from "@/components/QrPreview";
import { TopBar } from "@/components/TopBar";
import { getReceiptDownloadUrl, verifyReceipt } from "@/lib/api";
import { formatNairaFromKobo } from "@/lib/fees";
import { MOCK_TRANSACTIONS } from "@/lib/mock-data";
import type { TransactionRecord } from "@/types/edupay";

type CallbackState = "success" | "verifying" | "failed";

function formatPaidAt(iso: string | null): string {
  if (!iso) return "Just now";
  return new Date(iso).toLocaleString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const referenceParam =
    searchParams.get("reference") ||
    searchParams.get("trxref") ||
    MOCK_TRANSACTIONS[0].reference;
  const statusParam = searchParams.get("status")?.toLowerCase();

  const initialState: CallbackState =
    statusParam === "failed" || statusParam === "expired"
      ? "failed"
      : statusParam === "verifying"
      ? "verifying"
      : "success";

  const [viewState, setViewState] = useState<CallbackState>(initialState);
  const [transaction, setTransaction] = useState<TransactionRecord>(
    MOCK_TRANSACTIONS[0]
  );
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!referenceParam) return;
    let active = true;
    verifyReceipt(referenceParam)
      .then((res) => {
        if (!active) return;
        if (res.found && res.transaction) {
          setTransaction(res.transaction);
          if (res.transaction.status === "FAILED") {
            setViewState("failed");
          } else if (res.transaction.status === "PENDING") {
            setViewState("verifying");
          } else if (!statusParam) {
            setViewState("success");
          }
        }
      })
      .catch(() => {
        // Keep fallback state
      });
    return () => {
      active = false;
    };
  }, [referenceParam, statusParam]);

  function handleDownload() {
    setDownloading(true);
    const url = getReceiptDownloadUrl(transaction.reference);
    if (url.startsWith("http")) {
      window.open(url, "_blank");
    } else {
      window.location.href = url;
    }
    setTimeout(() => setDownloading(false), 1000);
  }

  return (
    <main className="flex-1 flex flex-col justify-center px-page-margin py-gutter-xl">
      <div className="w-full max-w-[480px] mx-auto flex flex-col gap-gutter-md">
        <div
          role="tablist"
          aria-label="Callback state preview"
          className="self-center inline-flex items-center gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container border border-light-outline-variant"
        >
          {(
            [
              { id: "success", label: "Verified" },
              { id: "verifying", label: "Verifying" },
              { id: "failed", label: "Failed" },
            ] as const
          ).map((tab) => {
            const isSelected = viewState === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setViewState(tab.id)}
                className={
                  isSelected
                    ? "px-gutter-md py-gutter-xs rounded-full font-label text-label-sm bg-light-surface text-light-on-surface shadow-sm transition-colors duration-state-change ease-state-change"
                    : "px-gutter-md py-gutter-xs rounded-full font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change ease-state-change"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm">
          {viewState === "success" && (
            <section className="flex flex-col gap-gutter-xl">
              <header className="flex flex-col items-center text-center gap-gutter-sm">
                <div
                  className="w-16 h-16 rounded-full bg-emerald-tint border border-light-primary-container flex items-center justify-center text-light-primary"
                  aria-hidden="true"
                >
                  <span
                    className="material-symbols-outlined text-display-lg"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                </div>
                <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                  Payment Verified!
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty max-w-prose">
                  Your receipt has been emailed to{" "}
                  <span className="font-label text-light-on-surface">
                    {transaction.studentEmail}
                  </span>
                </p>
              </header>

              <section
                aria-label="Receipt summary"
                className="w-full bg-light-surface-container rounded-md border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex items-center justify-between gap-gutter-md pb-gutter-sm border-b border-light-outline-variant">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Reference
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {transaction.reference}
                    </span>
                  </div>
                  <QrPreview />
                </div>

                <dl className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Student Name
                    </dt>
                    <dd className="font-label text-label-md text-light-on-surface text-right">
                      {transaction.studentName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Matric No
                    </dt>
                    <dd className="font-mono text-mono-md text-light-on-surface text-right tabular-nums">
                      {transaction.studentMatricNo}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Association
                    </dt>
                    <dd className="font-label text-label-md text-light-on-surface text-right">
                      {transaction.associationName.split("—")[0].trim()}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <dt className="font-body text-body-sm text-light-on-surface-variant">
                      Date &amp; Time
                    </dt>
                    <dd className="font-body text-body-sm text-light-on-surface text-right tabular-nums">
                      {formatPaidAt(transaction.paidAt)}
                    </dd>
                  </div>
                  <div className="border-t border-light-outline-variant pt-gutter-sm mt-gutter-xs flex items-center justify-between gap-gutter-md">
                    <dt className="font-label text-label-lg text-light-on-surface">
                      Amount Paid
                    </dt>
                    <dd className="font-headline text-title-md text-light-primary text-right tabular-nums">
                      {formatNairaFromKobo(transaction.totalPaidKobo)}
                    </dd>
                  </div>
                </dl>
              </section>

              <div className="flex flex-col gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    download
                  </span>
                  <span>
                    {downloading ? "Preparing PDF…" : "Download Receipt (PDF)"}
                  </span>
                </button>

                <Link
                  href="/checkout"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change"
                >
                  <span>Make Another Payment</span>
                </Link>
              </div>
            </section>
          )}

          {viewState === "verifying" && (
            <section className="flex flex-col items-center text-center gap-gutter-xl py-gutter-xl">
              <div
                className="w-16 h-16 rounded-full bg-emerald-tint border border-light-primary-container flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="w-8 h-8 rounded-full border-4 border-light-primary-container border-t-light-primary edupay-spinner" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface">
                  Verifying payment...
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty max-w-prose">
                  Confirming your split settlement with the payment gateway. This takes a few seconds.
                </p>
              </div>
              <div className="w-full bg-light-surface-container rounded-md border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Transaction Ref
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {transaction.reference}
                </span>
              </div>
            </section>
          )}

          {viewState === "failed" && (
            <section className="flex flex-col gap-gutter-xl">
              <header className="flex flex-col items-center text-center gap-gutter-sm">
                <div
                  className="w-16 h-16 rounded-full bg-light-error-container flex items-center justify-center text-light-on-error-container"
                  aria-hidden="true"
                >
                  <span
                    className="material-symbols-outlined text-display-lg"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    error
                  </span>
                </div>
                <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                  Payment Failed / Expired
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty max-w-prose">
                  Your session timed out or the bank declined the transfer. No dues were charged.
                </p>
              </header>

              <div className="w-full bg-light-surface-container rounded-md border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-md">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Reference
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {transaction.reference}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-md">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Association
                  </span>
                  <span className="font-label text-label-md text-light-on-surface">
                    {transaction.associationName.split("—")[0].trim()} (
                    {formatNairaFromKobo(transaction.totalPaidKobo)})
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <Link
                  href="/checkout"
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    refresh
                  </span>
                  <span>Retry Payment</span>
                </Link>
              </div>
            </section>
          )}
        </article>
      </div>
    </main>
  );
}

export default function PaymentCallbackPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar variant="public" />
      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center px-page-margin py-gutter-xl">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Loading payment status…
            </p>
          </main>
        }
      >
        <PaymentCallbackContent />
      </Suspense>
    </div>
  );
}
