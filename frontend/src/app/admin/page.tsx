"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/TopBar";
import {
  createAssociation,
  fetchAdminOverview,
  toggleAssociationStatus,
  upsertAssociationExecutive,
} from "@/lib/api";
import { formatNairaFromKobo, formatWholeNairaFromKobo } from "@/lib/fees";
import { MOCK_ASSOCIATIONS, NIGERIAN_BANKS } from "@/lib/mock-data";
import type { Association, AssociationType, StudentLevel } from "@/types/edupay";

function formatDuesRange(assoc: Association): string {
  const dues = assoc.levelDues;
  if (!dues || dues.length === 0) {
    return formatNairaFromKobo(assoc.duesAmountKobo);
  }
  const min = Math.min(...dues.map((d) => d.duesAmountKobo));
  const max = Math.max(...dues.map((d) => d.duesAmountKobo));
  const rangeLabel = `${dues[0].level}–${dues[dues.length - 1].level}`;
  if (min === max) {
    return `${rangeLabel} • ${formatWholeNairaFromKobo(min)}`;
  }
  return `${rangeLabel} • ${formatWholeNairaFromKobo(min)}–${formatWholeNairaFromKobo(max)}`;
}

export default function SuperAdminDashboardPage() {
  const [associations, setAssociations] =
    useState<Association[]>(MOCK_ASSOCIATIONS);
  const [selectedAssociationId, setSelectedAssociationId] = useState<
    string | null
  >(null);
  const [totalSuccessful, setTotalSuccessful] = useState(318);
  const [platformRevenueKobo, setPlatformRevenueKobo] = useState(6360000);
  const [cumulativeVolumeKobo, setCumulativeVolumeKobo] = useState(159000000);
  const [starterLimitKobo, setStarterLimitKobo] = useState(2000000000);

  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState<AssociationType>("");
  const [session, setSession] = useState("2026/2027");
  const [bankCode, setBankCode] = useState(NIGERIAN_BANKS[0].code);
  const [accountNumber, setAccountNumber] = useState("");
  const [duesNaira, setDuesNaira] = useState("3500");
  const [maxLevel, setMaxLevel] = useState<"400L" | "500L">("400L");
  const [platformFeeNaira, setPlatformFeeNaira] = useState("200");
  const [execEmail, setExecEmail] = useState("");
  const [execPassword, setExecPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal executive login state
  const [modalExecEmail, setModalExecEmail] = useState("");
  const [modalExecPassword, setModalExecPassword] = useState("");
  const [modalExecSaving, setModalExecSaving] = useState(false);
  const [modalExecMessage, setModalExecMessage] = useState<string | null>(null);
  const [modalExecError, setModalExecError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminOverview()
      .then((res) => {
        if (!active) return;
        setAssociations(res.associations);
        setTotalSuccessful(res.stats.totalSuccessfulTransactions);
        setPlatformRevenueKobo(res.stats.platformRevenueKobo);
        setCumulativeVolumeKobo(res.stats.cumulativeVolumeKobo);
        setStarterLimitKobo(res.stats.starterLimitKobo);
      })
      .catch(() => {
        // Keep initial mock view
      });
    return () => {
      active = false;
    };
  }, []);

  const activeCount = associations.filter((a) => a.isActive).length;
  const selectedAssociation =
    associations.find((a) => a.id === selectedAssociationId) ?? null;

  function openAssociationProfile(assoc: Association) {
    setSelectedAssociationId(assoc.id);
    setModalExecEmail(assoc.executiveEmail ?? "");
    setModalExecPassword("");
    setModalExecMessage(null);
    setModalExecError(null);
  }
  const volumePercent = Math.min(
    100,
    Math.round((cumulativeVolumeKobo / Math.max(1, starterLimitKobo)) * 100)
  );

  async function handleCreateAssociation(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Association name is required.");
      return;
    }
    if (!type.trim()) {
      setFormError("Association type is required.");
      return;
    }
    if (!/^\d{10}$/.test(accountNumber.trim())) {
      setFormError("Please enter a valid 10-digit NUBAN account number.");
      return;
    }

    if ((execEmail.trim() && !execPassword) || (!execEmail.trim() && execPassword)) {
      setFormError(
        "Provide both Executive Email and Password, or leave both blank."
      );
      return;
    }
    if (execPassword && execPassword.length < 6) {
      setFormError("Executive password must be at least 6 characters.");
      return;
    }

    const bank =
      NIGERIAN_BANKS.find((b) => b.code === bankCode) ?? NIGERIAN_BANKS[0];
    const duesAmountKobo = Math.round(Number(duesNaira || 0) * 100);
    const platformFeeKobo = Math.round(Number(platformFeeNaira || 0) * 100);
    const levels: StudentLevel[] =
      maxLevel === "500L"
        ? ["100L", "200L", "300L", "400L", "500L"]
        : ["100L", "200L", "300L", "400L"];
    const levelDues = levels.map((level) => ({ level, duesAmountKobo }));

    setSubmitting(true);
    try {
      const created = await createAssociation({
        name: name.trim(),
        type: type.trim().toUpperCase(),
        bankCode: bank.code,
        bankName: bank.name,
        accountNumber: accountNumber.trim(),
        duesAmountKobo,
        platformFeeKobo,
        academicSession: session,
        levelDues,
        ...(execEmail.trim() && execPassword
          ? {
              executiveEmail: execEmail.trim(),
              executivePassword: execPassword,
            }
          : {}),
      });
      setAssociations((prev) => [created, ...prev]);
      setName("");
      setType("");
      setAccountNumber("");
      setExecEmail("");
      setExecPassword("");
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to onboard association."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(assoc: Association) {
    const nextActive = !assoc.isActive;
    setAssociations((prev) =>
      prev.map((item) =>
        item.id === assoc.id ? { ...item, isActive: nextActive } : item
      )
    );
    try {
      await toggleAssociationStatus(assoc.id, nextActive);
    } catch {
      // Revert if backend call fails
      setAssociations((prev) =>
        prev.map((item) =>
          item.id === assoc.id ? { ...item, isActive: assoc.isActive } : item
        )
      );
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        variant="portal"
        brandTitle="EduPay Admin"
        badgeText="SUPER_ADMIN"
        badgeIcon="admin_panel_settings"
        badgeMono
        maxWidthClass="max-w-7xl"
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-page-margin md:px-gutter-xl py-gutter-xl flex flex-col gap-gutter-xl">
        <section
          aria-label="Platform metrics"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
        >
          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Active Associations
              </span>
              <span
                className="w-9 h-9 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  account_balance
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface tabular-nums">
              {activeCount}
            </p>
          </article>

          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Successful Payments
              </span>
              <span
                className="w-9 h-9 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  verified
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface tabular-nums">
              {totalSuccessful}
            </p>
          </article>

          <article className="h-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant">
                Platform Revenue
              </span>
              <span
                className="w-9 h-9 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-title-md">
                  payments
                </span>
              </span>
            </div>
            <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-primary tabular-nums">
              {formatNairaFromKobo(platformRevenueKobo)}
            </p>
          </article>
        </section>

        <section
          aria-labelledby="volume-monitor-title"
          className="bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md text-light-primary"
                aria-hidden="true"
              >
                monitoring
              </span>
              <h2
                id="volume-monitor-title"
                className="font-headline text-title-md text-light-on-surface"
              >
                Starter Business Volume Monitor
              </h2>
            </div>
            <p className="font-label text-label-md text-light-on-surface tabular-nums">
              {formatWholeNairaFromKobo(cumulativeVolumeKobo)} /{" "}
              {formatWholeNairaFromKobo(starterLimitKobo)} Starter Limit (
              {volumePercent}%)
            </p>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div
              className="relative w-full h-3 rounded-full bg-light-surface-container overflow-hidden"
              role="progressbar"
              aria-valuenow={volumePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Starter business volume ${volumePercent} percent used`}
            >
              <div
                className="h-full rounded-full bg-light-primary transition-all"
                style={{ width: `${volumePercent}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-px bg-light-outline"
                style={{ left: "65%" }}
                aria-hidden="true"
              />
              <div
                className="absolute top-0 bottom-0 w-px bg-light-error"
                style={{ left: "85%" }}
                aria-hidden="true"
              />
            </div>
            <div className="relative w-full h-4 font-label text-label-sm text-light-on-surface-variant tabular-nums">
              <span className="absolute left-0 whitespace-nowrap">0%</span>
              <span
                className="absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: "65%" }}
              >
                65% Alert
              </span>
              <span
                className="absolute -translate-x-1/2 text-light-error whitespace-nowrap"
                style={{ left: "85%" }}
              >
                85% Cap
              </span>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <section
            aria-labelledby="onboard-heading"
            className="lg:col-span-5 bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg"
          >
            <header className="flex flex-col gap-gutter-xs">
              <h2
                id="onboard-heading"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Onboard Association
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Create a verified split-payment subaccount for a campus association.
              </p>
            </header>

            <form
              onSubmit={handleCreateAssociation}
              className="flex flex-col gap-gutter-md"
              noValidate
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm"
                >
                  {formError}
                </div>
              )}

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-md text-light-on-surface">
                  Association Name
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. NAMSN — Dept. of Mathematics"
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Type
                  </span>
                  <input
                    type="text"
                    required
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    placeholder="e.g. DEPARTMENT, FACULTY, SUG"
                    className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Session
                  </span>
                  <select
                    value={session}
                    onChange={(e) => setSession(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  >
                    <option value="2026/2027">2026/2027</option>
                    <option value="2025/2026">2025/2026</option>
                  </select>
                </label>
              </div>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-md text-light-on-surface">
                  Settlement Bank
                </span>
                <select
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                >
                  {NIGERIAN_BANKS.map((bank) => (
                    <option key={bank.code} value={bank.code}>
                      {bank.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs w-full">
                <span className="font-label text-label-md text-light-on-surface">
                  Account Number (10-digit NUBAN)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={accountNumber}
                  onChange={(e) =>
                    setAccountNumber(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="0123456789"
                  className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-mono text-mono-md text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Base Dues (₦)
                  </span>
                  <input
                    type="number"
                    min={500}
                    step={100}
                    required
                    value={duesNaira}
                    onChange={(e) => setDuesNaira(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Levels
                  </span>
                  <select
                    value={maxLevel}
                    onChange={(e) => setMaxLevel(e.target.value as "400L" | "500L")}
                    className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  >
                    <option value="400L">100L–400L</option>
                    <option value="500L">100L–500L</option>
                  </select>
                </label>

                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Platform Fee (₦)
                  </span>
                  <input
                    type="number"
                    min={50}
                    step={50}
                    required
                    value={platformFeeNaira}
                    onChange={(e) => setPlatformFeeNaira(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                  />
                </label>
              </div>

              {/* Optional Executive Login Creation */}
              <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-sm">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Executive Portal Login (Optional)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Executive Email
                    </span>
                    <input
                      type="email"
                      value={execEmail}
                      onChange={(e) => setExecEmail(e.target.value)}
                      placeholder="president@assoc.edu.ng"
                      className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Password
                    </span>
                    <input
                      type="password"
                      value={execPassword}
                      onChange={(e) => setExecPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-gutter-xs w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
              >
                <span
                  className="material-symbols-outlined text-title-md"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span>
                  {submitting
                    ? "Verifying Subaccount…"
                    : "Create & Verify Subaccount"}
                </span>
              </button>
            </form>
          </section>

          <section
            aria-labelledby="associations-table-heading"
            className="lg:col-span-7 bg-light-surface rounded-lg border border-light-outline-variant shadow-sm flex flex-col"
          >
            <header className="p-gutter-lg md:p-gutter-xl border-b border-light-outline-variant flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2
                  id="associations-table-heading"
                  className="font-headline text-headline-md text-light-on-surface"
                >
                  Onboarded Associations
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Verified split-settlement subaccounts across campus
                </p>
              </div>
            </header>

            <div className="w-full overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Name
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Type
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Verified Bank Account
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Subaccount Code
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap text-right"
                    >
                      Dues (₦)
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap text-right"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-md py-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap text-right"
                    >
                      Profile
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {associations.map((assoc) => (
                    <tr
                      key={assoc.id}
                      className="hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
                    >
                      <td className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface">
                        <button
                          type="button"
                          onClick={() => openAssociationProfile(assoc)}
                          className="text-left hover:text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                        >
                          {assoc.name}
                        </button>
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap">
                        <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded bg-light-surface-container text-light-on-surface-variant font-mono text-label-sm">
                          {assoc.type}
                        </span>
                      </td>
                      <td className="px-gutter-md py-gutter-md font-body text-body-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {assoc.bankName ?? "Bank"} • {assoc.accountNumber ?? "—"}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-mono text-label-sm text-light-on-surface whitespace-nowrap">
                        {assoc.subaccountCode ?? "—"}
                      </td>
                      <td className="px-gutter-md py-gutter-md font-label text-label-md text-light-on-surface whitespace-nowrap text-right tabular-nums">
                        {formatDuesRange(assoc)}
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(assoc)}
                          aria-pressed={assoc.isActive}
                          className={
                            assoc.isActive
                              ? "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm"
                              : "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant font-label text-label-sm"
                          }
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              assoc.isActive
                                ? "bg-light-primary"
                                : "bg-light-outline"
                            }`}
                            aria-hidden="true"
                          />
                          <span>{assoc.isActive ? "Active" : "Inactive"}</span>
                        </button>
                      </td>
                      <td className="px-gutter-md py-gutter-md whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => openAssociationProfile(assoc)}
                          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                        >
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {/* Association Profile Modal */}
      {selectedAssociation && (
        <div
          className="fixed inset-0 z-50 bg-slate-navy/50 flex items-center justify-center p-page-margin"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assoc-profile-title"
          onClick={() => setSelectedAssociationId(null)}
        >
          <article
            className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto bg-light-surface rounded-lg border border-light-outline-variant shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="px-gutter-xl py-gutter-lg border-b border-light-outline-variant flex items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center gap-gutter-sm">
                  <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded bg-light-surface-container text-light-on-surface-variant font-mono text-label-sm">
                    {selectedAssociation.type}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {selectedAssociation.academicSession} Session
                  </span>
                </div>
                <h2
                  id="assoc-profile-title"
                  className="font-headline text-headline-md text-light-on-surface"
                >
                  {selectedAssociation.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAssociationId(null)}
                aria-label="Close association profile"
                className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                <span className="material-symbols-outlined text-title-md">
                  close
                </span>
              </button>
            </header>

            <div className="p-gutter-xl flex flex-col gap-gutter-lg">
              {/* Active / Non-Active Toggle Card */}
              <div className="rounded-md bg-light-surface-container border border-light-outline-variant p-gutter-lg flex items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Association Status
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {selectedAssociation.isActive
                      ? "Active — visible on Student Checkout"
                      : "Inactive — hidden from Student Checkout"}
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={selectedAssociation.isActive}
                  onClick={() => void handleToggleStatus(selectedAssociation)}
                  className={
                    selectedAssociation.isActive
                      ? "inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-sm shadow-sm transition-colors duration-state-change ease-state-change"
                      : "inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-light-surface border border-light-outline text-light-on-surface-variant font-label text-label-sm transition-colors duration-state-change ease-state-change"
                  }
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      selectedAssociation.isActive
                        ? "bg-light-primary-container"
                        : "bg-light-outline"
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {selectedAssociation.isActive ? "Active" : "Inactive"}
                  </span>
                </button>
              </div>

              {/* Settlement & Fee Profile */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Settlement Bank
                  </dt>
                  <dd className="font-label text-label-md text-light-on-surface">
                    {selectedAssociation.bankName ?? "Bank"}
                  </dd>
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Account Number (NUBAN)
                  </dt>
                  <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {selectedAssociation.accountNumber ?? "—"}
                  </dd>
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Verified Account Name
                  </dt>
                  <dd className="font-label text-label-md text-light-on-surface">
                    {selectedAssociation.accountName ?? "Verified Account"}
                  </dd>
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Subaccount Code
                  </dt>
                  <dd className="font-mono text-mono-md text-light-on-surface">
                    {selectedAssociation.subaccountCode ?? "—"}
                  </dd>
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Dues Schedule
                  </dt>
                  <dd className="font-headline text-title-md text-light-on-surface tabular-nums">
                    {formatDuesRange(selectedAssociation)}
                  </dd>
                </div>

                <div className="flex flex-col gap-gutter-xs p-gutter-md rounded border border-light-outline-variant">
                  <dt className="font-label text-label-sm text-light-on-surface-variant">
                    Platform Service Fee
                  </dt>
                  <dd className="font-headline text-title-md text-light-primary tabular-nums">
                    {formatNairaFromKobo(selectedAssociation.platformFeeKobo)}
                  </dd>
                </div>
              </dl>

              {/* Executive Portal Login Management */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setModalExecError(null);
                  setModalExecMessage(null);
                  if (!modalExecEmail.trim()) {
                    setModalExecError("Executive email is required.");
                    return;
                  }
                  if (modalExecPassword.length < 6) {
                    setModalExecError(
                      "Password must be at least 6 characters."
                    );
                    return;
                  }
                  setModalExecSaving(true);
                  try {
                    const updated = await upsertAssociationExecutive(
                      selectedAssociation.id,
                      {
                        email: modalExecEmail.trim(),
                        password: modalExecPassword,
                      }
                    );
                    setAssociations((prev) =>
                      prev.map((a) =>
                        a.id === selectedAssociation.id
                          ? { ...a, executiveEmail: updated.executiveEmail }
                          : a
                      )
                    );
                    setModalExecPassword("");
                    setModalExecMessage(
                      `Login saved for ${updated.executiveEmail}`
                    );
                  } catch (err) {
                    setModalExecError(
                      err instanceof Error
                        ? err.message
                        : "Failed to save executive login."
                    );
                  } finally {
                    setModalExecSaving(false);
                  }
                }}
                className="rounded-md border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Executive Portal Login
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {selectedAssociation.executiveEmail
                      ? `Current login: ${selectedAssociation.executiveEmail}`
                      : "No executive login set yet for this association."}
                  </p>
                </div>

                {modalExecError && (
                  <div
                    role="alert"
                    className="rounded bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs font-body text-body-sm"
                  >
                    {modalExecError}
                  </div>
                )}
                {modalExecMessage && (
                  <div
                    role="status"
                    className="rounded bg-emerald-tint text-on-emerald-tint border border-light-primary-container px-gutter-md py-gutter-xs font-body text-body-sm"
                  >
                    {modalExecMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Executive Email
                    </span>
                    <input
                      type="email"
                      required
                      value={modalExecEmail}
                      onChange={(e) => setModalExecEmail(e.target.value)}
                      placeholder="president@assoc.edu.ng"
                      className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-sm text-light-on-surface">
                      New Password
                    </span>
                    <input
                      type="password"
                      required
                      value={modalExecPassword}
                      onChange={(e) => setModalExecPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={modalExecSaving}
                  className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-emerald-hover disabled:opacity-70 transition-colors duration-state-change"
                >
                  <span>
                    {modalExecSaving
                      ? "Saving…"
                      : selectedAssociation.executiveEmail
                      ? "Update Executive Login"
                      : "Create Executive Login"}
                  </span>
                </button>
              </form>
            </div>

            <footer className="px-gutter-xl py-gutter-md bg-light-surface-container-low border-t border-light-outline-variant flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedAssociationId(null)}
                className="px-gutter-lg py-gutter-sm rounded-md bg-light-surface border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container"
              >
                Close
              </button>
            </footer>
          </article>
        </div>
      )}
    </div>
  );
}
