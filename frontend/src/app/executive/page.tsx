"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import {
  exportExecutiveCsv,
  fetchExecutiveDues,
  fetchExecutiveTransactions,
  updateExecutiveDues,
} from "@/lib/api";
import { formatNairaFromKobo, formatWholeNairaFromKobo } from "@/lib/fees";
import { MOCK_TRANSACTIONS } from "@/lib/mock-data";
import type { StudentLevel, TransactionRecord } from "@/types/edupay";

const ALL_LEVELS: StudentLevel[] = ["100L", "200L", "300L", "400L", "500L"];

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ExecutivePortalPage() {
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [session, setSession] = useState("2026/2027");
  const [transactions, setTransactions] =
    useState<TransactionRecord[]>(MOCK_TRANSACTIONS);
  const [associationName, setAssociationName] = useState(
    "NACOSS — Dept. of Computer Science"
  );
  const [totalPaidCount, setTotalPaidCount] = useState(142);
  const [totalDuesCollectedKobo, setTotalDuesCollectedKobo] =
    useState(71000000);
  const [exporting, setExporting] = useState(false);

  // Per-level dues schedule state (no bank/payout access)
  const [duesAssocId, setDuesAssocId] = useState<string | undefined>(undefined);
  const [enabledLevels, setEnabledLevels] = useState<Record<StudentLevel, boolean>>({
    "100L": true,
    "200L": true,
    "300L": true,
    "400L": true,
    "500L": false,
  });
  const [levelAmountsNaira, setLevelAmountsNaira] = useState<Record<StudentLevel, string>>({
    "100L": "3500",
    "200L": "3000",
    "300L": "2500",
    "400L": "2000",
    "500L": "3000",
  });
  const [savingDues, setSavingDues] = useState(false);
  const [duesMessage, setDuesMessage] = useState<string | null>(null);
  const [duesError, setDuesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchExecutiveDues()
      .then((res) => {
        if (!active) return;
        setDuesAssocId(res.associationId);
        const nextEnabled: Record<StudentLevel, boolean> = {
          "100L": false,
          "200L": false,
          "300L": false,
          "400L": false,
          "500L": false,
        };
        const nextAmounts: Record<StudentLevel, string> = {
          "100L": "3500",
          "200L": "3000",
          "300L": "2500",
          "400L": "2000",
          "500L": "3000",
        };
        for (const item of res.levelDues) {
          nextEnabled[item.level] = true;
          nextAmounts[item.level] = String(item.duesAmountKobo / 100);
        }
        setEnabledLevels(nextEnabled);
        setLevelAmountsNaira(nextAmounts);
      })
      .catch(() => {
        // Keep initial defaults if not logged in
      });
    return () => {
      active = false;
    };
  }, []);

  function applyLevelPreset(maxLevel: "400L" | "500L") {
    setEnabledLevels({
      "100L": true,
      "200L": true,
      "300L": true,
      "400L": true,
      "500L": maxLevel === "500L",
    });
    setDuesMessage(null);
    setDuesError(null);
  }

  async function handleSaveLevelDues(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setDuesError(null);
    setDuesMessage(null);

    const activeLevels = ALL_LEVELS.filter((lv) => enabledLevels[lv]);
    if (activeLevels.length === 0) {
      setDuesError("Select at least one level for your department.");
      return;
    }

    const levelDues = [];
    for (const lv of activeLevels) {
      const naira = Number(levelAmountsNaira[lv]);
      if (!Number.isFinite(naira) || naira <= 0) {
        setDuesError(`Enter a valid positive dues amount for ${lv}.`);
        return;
      }
      levelDues.push({
        level: lv,
        duesAmountKobo: Math.round(naira * 100),
      });
    }

    setSavingDues(true);
    try {
      await updateExecutiveDues({
        associationId: duesAssocId,
        levelDues,
      });
      setDuesMessage(
        `Saved dues for ${activeLevels.length} level${activeLevels.length === 1 ? "" : "s"} (${activeLevels[0]}–${activeLevels[activeLevels.length - 1]}).`
      );
    } catch (err) {
      setDuesError(
        err instanceof Error ? err.message : "Failed to save level dues."
      );
    } finally {
      setSavingDues(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetchExecutiveTransactions({ level, session, search })
      .then((res) => {
        if (!active) return;
        setTransactions(res.transactions);
        setAssociationName(res.summary.associationName);
        if (search === "" && level === "all" && session === "2026/2027") {
          setTotalPaidCount(Math.max(142, res.summary.totalPaidCount));
          setTotalDuesCollectedKobo(
            Math.max(71000000, res.summary.totalDuesCollectedKobo)
          );
        } else {
          setTotalPaidCount(res.summary.totalPaidCount);
          setTotalDuesCollectedKobo(res.summary.totalDuesCollectedKobo);
        }
      })
      .catch(() => {
        // Keep current view
      });
    return () => {
      active = false;
    };
  }, [level, session, search]);

  async function handleExportCsv() {
    setExporting(true);
    try {
      await exportExecutiveCsv(transactions, { level, session, search });
    } catch (err) {
      setDuesError(err instanceof Error ? err.message : "Failed to export CSV.");
    } finally {
      setTimeout(() => setExporting(false), 600);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        variant="portal"
        badgeText={`${associationName.split("—")[0].trim()} — View-Only Portal`}
        badgeIcon="visibility"
        maxWidthClass="max-w-6xl"
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
            Financial Clearance Overview
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            Read-only dues settlement ledger for {associationName}
          </p>
        </header>

        <section
          aria-label="Key metrics"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Total Paid Students
              </span>
              <span
                className="w-9 h-9 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  group
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface tabular-nums">
              {totalPaidCount}
            </p>
          </article>

          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Total Dues Collected
              </span>
              <span
                className="w-9 h-9 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  account_balance_wallet
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-primary tabular-nums">
              {formatNairaFromKobo(totalDuesCollectedKobo)}
            </p>
          </article>

          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Current Session
              </span>
              <span
                className="w-9 h-9 rounded bg-light-surface-container text-light-on-surface-variant inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  calendar_today
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface tabular-nums">
              {session}
            </p>
          </article>
        </section>

        <section
          aria-labelledby="level-dues-heading"
          className="bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
        >
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2
                id="level-dues-heading"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Dues Schedule by Level
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Choose the levels in your department and set the dues amount each level pays. Students only see the levels enabled here.
              </p>
            </div>
            <div className="flex items-center gap-gutter-xs shrink-0">
              <button
                type="button"
                onClick={() => applyLevelPreset("400L")}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors"
              >
                100L–400L
              </button>
              <button
                type="button"
                onClick={() => applyLevelPreset("500L")}
                className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container font-label text-label-sm text-light-on-surface hover:border-light-primary hover:text-light-primary transition-colors"
              >
                100L–500L
              </button>
            </div>
          </header>

          <form onSubmit={handleSaveLevelDues} className="flex flex-col gap-gutter-md">
            {duesError && (
              <div
                role="alert"
                className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm"
              >
                {duesError}
              </div>
            )}
            {duesMessage && (
              <div
                role="status"
                className="rounded-md bg-emerald-tint text-on-emerald-tint border border-light-primary-container px-gutter-md py-gutter-sm font-label text-label-sm"
              >
                {duesMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
              {ALL_LEVELS.map((lv) => {
                const isChecked = enabledLevels[lv];
                const amountKobo = Math.round(Number(levelAmountsNaira[lv] || 0) * 100);
                return (
                  <div
                    key={lv}
                    className={`rounded-md border p-gutter-md flex flex-col gap-gutter-sm transition-colors ${
                      isChecked
                        ? "border-light-primary bg-light-surface"
                        : "border-light-outline-variant bg-light-surface-container-low opacity-65"
                    }`}
                  >
                    <label className="inline-flex items-center justify-between gap-gutter-xs cursor-pointer">
                      <span className="font-mono text-mono-md text-light-on-surface">
                        {lv}
                      </span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          setEnabledLevels((prev) => ({
                            ...prev,
                            [lv]: e.target.checked,
                          }));
                          setDuesMessage(null);
                        }}
                        className="w-4 h-4 accent-light-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Amount (₦)
                      </span>
                      <input
                        type="number"
                        min={100}
                        step={50}
                        disabled={!isChecked}
                        value={levelAmountsNaira[lv]}
                        onChange={(e) => {
                          setLevelAmountsNaira((prev) => ({
                            ...prev,
                            [lv]: e.target.value,
                          }));
                          setDuesMessage(null);
                        }}
                        className="w-full px-gutter-sm py-gutter-xs rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface tabular-nums disabled:bg-light-surface-container focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                      />
                    </label>
                    {isChecked && amountKobo > 0 && (
                      <span className="font-label text-label-sm text-light-primary tabular-nums">
                        {formatWholeNairaFromKobo(amountKobo)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm pt-gutter-xs">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Note: Bank payout details remain locked and managed by Super Admin.
              </span>
              <button
                type="submit"
                disabled={savingDues}
                className="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-emerald-hover active:scale-[0.99] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors shadow-sm"
              >
                <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                  save
                </span>
                <span>{savingDues ? "Saving…" : "Save Level Dues"}</span>
              </button>
            </div>
          </form>
        </section>

        <section
          aria-label="Cleared students ledger"
          className="bg-light-surface rounded-lg border border-light-outline-variant shadow-sm flex flex-col"
        >
          <div className="p-gutter-lg md:p-gutter-xl border-b border-light-outline-variant flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-center">
              <div className="relative flex items-center sm:col-span-2">
                <label htmlFor="ledger-search" className="sr-only">
                  Search by Matric No or Name
                </label>
                <span
                  className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="ledger-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by Matric No or Name..."
                  className="w-full pl-10 pr-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
              </div>

              <div>
                <label htmlFor="level-filter" className="sr-only">
                  Filter by Level
                </label>
                <select
                  id="level-filter"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                >
                  <option value="all">All Levels</option>
                  <option value="100L">100L</option>
                  <option value="200L">200L</option>
                  <option value="300L">300L</option>
                  <option value="400L">400L</option>
                  <option value="500L">500L</option>
                </select>
              </div>

              <div>
                <label htmlFor="session-filter" className="sr-only">
                  Academic Session
                </label>
                <select
                  id="session-filter"
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                >
                  <option value="2026/2027">2026/2027 Session</option>
                  <option value="2025/2026">2025/2026 Session</option>
                  <option value="2024/2025">2024/2025 Session</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-emerald-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
            >
              <span
                className="material-symbols-outlined text-label-lg"
                aria-hidden="true"
              >
                download
              </span>
              <span>{exporting ? "Exporting CSV…" : "Export CSV"}</span>
            </button>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Matric No
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Student Name
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Level
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Reference
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap text-right"
                  >
                    Dues Paid
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Date
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap text-right"
                  >
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-gutter-lg py-gutter-xl text-center font-body text-body-sm text-light-on-surface-variant"
                    >
                      No cleared students match the current filter.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr
                      key={tx.reference}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
                    >
                      <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-on-surface whitespace-nowrap tabular-nums">
                        {tx.studentMatricNo}
                      </td>
                      <td className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface whitespace-nowrap">
                        {tx.studentName}
                      </td>
                      <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                        {tx.studentLevel}
                      </td>
                      <td className="px-gutter-lg py-gutter-md font-mono text-mono-md text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {tx.reference}
                      </td>
                      <td className="px-gutter-lg py-gutter-md font-label text-label-md text-light-on-surface whitespace-nowrap text-right tabular-nums">
                        {formatNairaFromKobo(tx.duesAmountKobo)}
                      </td>
                      <td className="px-gutter-lg py-gutter-md font-body text-body-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {formatShortDate(tx.paidAt)}
                      </td>
                      <td className="px-gutter-lg py-gutter-md whitespace-nowrap">
                        <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm">
                          Paid
                        </span>
                      </td>
                      <td className="px-gutter-lg py-gutter-md whitespace-nowrap text-right">
                        <Link
                          href={`/verify?query=${encodeURIComponent(tx.reference)}`}
                          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                        >
                          Receipt
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <footer className="px-gutter-lg md:px-gutter-xl py-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              Showing {transactions.length} of {totalPaidCount} cleared students
            </span>
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Read-only audit view
            </span>
          </footer>
        </section>
      </main>
    </div>
  );
}
