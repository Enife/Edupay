"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { getReceiptDownloadUrl, verifyReceipt } from "@/lib/api";
import { formatNairaFromKobo } from "@/lib/fees";
import { MOCK_TRANSACTIONS } from "@/lib/mock-data";
import type { TransactionRecord } from "@/types/edupay";

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function VerifyReceiptContent() {
  const searchParams = useSearchParams();
  const initialQuery =
    searchParams.get("query") ||
    searchParams.get("ref") ||
    MOCK_TRANSACTIONS[0].reference;

  const [query, setQuery] = useState(initialQuery);
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState(true);
  const [transaction, setTransaction] = useState<TransactionRecord | null>(
    MOCK_TRANSACTIONS[0]
  );
  const [downloading, setDownloading] = useState(false);

  async function runLookup(searchValue: string) {
    setSearching(true);
    try {
      const res = await verifyReceipt(searchValue);
      setFound(res.found);
      setTransaction(res.transaction);
    } catch {
      setFound(false);
      setTransaction(null);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    if (!initialQuery) return;
    let active = true;
    verifyReceipt(initialQuery)
      .then((res) => {
        if (!active) return;
        setFound(res.found);
        setTransaction(res.transaction);
      })
      .catch(() => {
        if (!active) return;
        setFound(false);
        setTransaction(null);
      });
    return () => {
      active = false;
    };
  }, [initialQuery]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!query.trim()) return;
    void runLookup(query.trim());
  }

  function handleDownload() {
    if (!transaction) return;
    setDownloading(true);
    const url = getReceiptDownloadUrl(transaction.reference);
    if (url.startsWith("http")) {
      window.open(url, "_blank");
    }
    setTimeout(() => setDownloading(false), 1000);
  }

  return (
    <main className="flex-1 px-page-margin py-gutter-xl">
      <div className="w-full max-w-[480px] mx-auto flex flex-col gap-gutter-xl">
        <section aria-labelledby="verify-heading" className="flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs">
            <h1
              id="verify-heading"
              className="font-headline text-headline-lg text-light-on-surface text-balance"
            >
              Verify Dues Receipt
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty max-w-prose">
              Enter a Receipt Reference or Matriculation Number to confirm payment status
            </p>
          </header>

          <form onSubmit={handleSubmit} className="flex items-stretch gap-gutter-sm" role="search">
            <label htmlFor="receipt-query" className="sr-only">
              Receipt Reference or Matriculation Number
            </label>
            <div className="relative flex-1 flex items-center">
              <span
                className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="receipt-query"
                name="query"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ref ID or Matric No"
                className="w-full pl-10 pr-gutter-md py-gutter-md rounded-md border border-light-outline-variant bg-light-surface font-mono text-mono-md text-light-on-surface placeholder:font-body placeholder:text-body-sm placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="shrink-0 inline-flex items-center justify-center px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
            >
              <span>{searching ? "Checking…" : "Verify"}</span>
            </button>
          </form>
        </section>

        {found && transaction ? (
          <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-xl">
            <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Official Record
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Dues Clearance
                </h2>
              </div>

              <span
                role="status"
                className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm"
              >
                <span
                  className="material-symbols-outlined text-label-md text-light-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  verified
                </span>
                <span>VERIFIED PAID</span>
              </span>
            </header>

            <dl className="grid grid-cols-2 gap-x-gutter-lg gap-y-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Student Name
                </dt>
                <dd className="font-label text-label-md text-light-on-surface">
                  {transaction.studentName}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Matric No
                </dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {transaction.studentMatricNo}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Level
                </dt>
                <dd className="font-label text-label-md text-light-on-surface">
                  {transaction.studentLevel}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Association
                </dt>
                <dd className="font-label text-label-md text-light-on-surface">
                  {transaction.associationName.split("—")[0].trim()}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Academic Session
                </dt>
                <dd className="font-label text-label-md text-light-on-surface tabular-nums">
                  {transaction.academicSession}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Reference ID
                </dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {transaction.reference}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Date Paid
                </dt>
                <dd className="font-label text-label-md text-light-on-surface tabular-nums">
                  {formatShortDate(transaction.paidAt)}
                </dd>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-label text-label-sm text-light-on-surface-variant">
                  Amount
                </dt>
                <dd className="font-headline text-title-md text-light-primary tabular-nums">
                  {formatNairaFromKobo(transaction.totalPaidKobo)}
                </dd>
              </div>
            </dl>

            <footer className="pt-gutter-sm border-t border-light-outline-variant">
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
                  {downloading ? "Preparing Official PDF…" : "Download Official Receipt (PDF)"}
                </span>
              </button>
            </footer>
          </article>
        ) : (
          <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col items-center text-center gap-gutter-md">
            <span
              role="status"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
            >
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                cancel
              </span>
              <span>NOT FOUND</span>
            </span>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No verified payment matched <span className="font-mono text-light-on-surface">{query}</span>. Double-check the reference ID or matriculation number.
            </p>
          </article>
        )}
      </div>
    </main>
  );
}

export default function VerifyReceiptPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar variant="public" activeRoute="verify" />
      <Suspense
        fallback={
          <main className="flex-1 flex items-center justify-center px-page-margin py-gutter-xl">
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Loading verification tool…
            </p>
          </main>
        }
      >
        <VerifyReceiptContent />
      </Suspense>
    </div>
  );
}
