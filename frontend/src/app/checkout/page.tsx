"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { fetchActiveAssociations, initializeCheckout } from "@/lib/api";
import {
  calculateFeeBreakdown,
  formatNairaFromKobo,
  formatWholeNairaFromKobo,
} from "@/lib/fees";
import {
  ACADEMIC_SESSIONS,
  MOCK_ASSOCIATIONS,
  MOCK_INSTITUTIONS,
} from "@/lib/mock-data";
import type { Association, StudentLevel } from "@/types/edupay";

const LEVELS: StudentLevel[] = ["100L", "200L", "300L", "400L", "500L"];
void LEVELS;

export default function StudentCheckoutPage() {
  const router = useRouter();
  const [step, setStep] = useState<"form" | "verify">("form");
  const [associations, setAssociations] = useState<Association[]>(MOCK_ASSOCIATIONS);
  const [institutionName, setInstitutionName] = useState(MOCK_INSTITUTIONS[0]);
  const [selectedId, setSelectedId] = useState<string>(MOCK_ASSOCIATIONS[0].id);
  const [academicSession, setAcademicSession] = useState(ACADEMIC_SESSIONS[0]);
  const [matricNo, setMatricNo] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState<StudentLevel>("200L");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchActiveAssociations()
      .then((list) => {
        if (!active || list.length === 0) return;
        setAssociations(list);
        setSelectedId((prev) =>
          list.some((a) => a.id === prev) ? prev : list[0].id
        );
      })
      .catch(() => {
        // Keep initial associations if fetch fails in offline preview
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedAssociation = useMemo(
    () => associations.find((a) => a.id === selectedId) ?? associations[0],
    [associations, selectedId]
  );

  const availableLevelDues = useMemo(() => {
    if (selectedAssociation.levelDues && selectedAssociation.levelDues.length > 0) {
      return selectedAssociation.levelDues;
    }
    return [{ level: "100L" as StudentLevel, duesAmountKobo: selectedAssociation.duesAmountKobo }];
  }, [selectedAssociation]);

  const activeLevelDue =
    availableLevelDues.find((d) => d.level === level) ?? availableLevelDues[0];

  const breakdown = useMemo(
    () =>
      calculateFeeBreakdown(
        activeLevelDue.duesAmountKobo,
        selectedAssociation.platformFeeKobo
      ),
    [activeLevelDue, selectedAssociation]
  );

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormComplete =
    Boolean(institutionName.trim()) &&
    Boolean(academicSession.trim()) &&
    Boolean(matricNo.trim()) &&
    Boolean(fullName.trim()) &&
    isEmailValid;

  function handleContinueToVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!institutionName.trim()) {
      setError("Please select or enter your institution.");
      return;
    }
    if (!matricNo.trim()) {
      setError("Please enter your matriculation number.");
      return;
    }
    if (!fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!isEmailValid) {
      setError("Please enter a valid email address for your receipt.");
      return;
    }

    setStep("verify");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleConfirmAndPay() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await initializeCheckout({
        institutionName: institutionName.trim(),
        associationId: selectedAssociation.id,
        studentMatricNo: matricNo.trim(),
        studentName: fullName.trim(),
        studentEmail: email.trim(),
        studentLevel: activeLevelDue.level,
        academicSession,
      });

      if (res.checkoutUrl.startsWith("/")) {
        router.push(res.checkoutUrl);
      } else {
        window.location.href = res.checkoutUrl;
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to initialize payment. Please try again."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar variant="public" activeRoute="checkout" />

      <main className="flex-1 flex flex-col justify-center px-page-margin py-gutter-xl">
        <div className="w-full max-w-[540px] mx-auto">
          {step === "form" ? (
            <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-xl">
              <header className="flex flex-col items-center text-center gap-gutter-sm">
                <span
                  role="status"
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm"
                >
                  <span
                    className="material-symbols-outlined text-label-md"
                    aria-hidden="true"
                  >
                    bolt
                  </span>
                  <span>30-SECOND PAYMENT</span>
                </span>

                <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                  Pay your school dues
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  Fill in your details correctly to generate your payment receipt.
                </p>
              </header>

              <form
                onSubmit={handleContinueToVerify}
                className="flex flex-col gap-gutter-lg"
                noValidate
              >
                {error && (
                  <div
                    role="alert"
                    className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm"
                  >
                    {error}
                  </div>
                )}

                <label className="flex flex-col gap-gutter-xs w-full">
                  <span className="font-label text-label-md text-light-on-surface">
                    Your Institution
                  </span>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined absolute left-3 text-light-on-surface-variant text-title-md pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      name="institution"
                      type="text"
                      list="edupay-institutions"
                      required
                      value={institutionName}
                      onChange={(e) => setInstitutionName(e.target.value)}
                      placeholder="Search for your institution..."
                      className="w-full pl-10 pr-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                    <datalist id="edupay-institutions">
                      {MOCK_INSTITUTIONS.map((inst) => (
                        <option key={inst} value={inst} />
                      ))}
                    </datalist>
                  </div>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Association / Due Type
                    </span>
                    <select
                      name="association"
                      value={selectedId}
                      onChange={(e) => setSelectedId(e.target.value)}
                      className="w-full pl-gutter-md pr-gutter-xl py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    >
                      {associations.map((assoc) => (
                        <option key={assoc.id} value={assoc.id}>
                          {assoc.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Academic Session
                    </span>
                    <select
                      name="session"
                      value={academicSession}
                      onChange={(e) => setAcademicSession(e.target.value)}
                      className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    >
                      {ACADEMIC_SESSIONS.map((sess) => (
                        <option key={sess} value={sess}>
                          {sess}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Matriculation Number
                    </span>
                    <input
                      name="matric"
                      type="text"
                      inputMode="numeric"
                      required
                      value={matricNo}
                      onChange={(e) => setMatricNo(e.target.value)}
                      placeholder="e.g. 2345"
                      className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-mono text-mono-md text-light-on-surface placeholder:font-body placeholder:text-body-md placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Level
                    </span>
                    <select
                      name="level"
                      value={activeLevelDue.level}
                      onChange={(e) => setLevel(e.target.value as StudentLevel)}
                      className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    >
                      {availableLevelDues.map((entry) => (
                        <option key={entry.level} value={entry.level}>
                          {entry.level} — {formatWholeNairaFromKobo(entry.duesAmountKobo)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Full Name
                    </span>
                    <input
                      name="fullname"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                  </label>

                  <label className="flex flex-col gap-gutter-xs w-full">
                    <span className="font-label text-label-md text-light-on-surface">
                      Email Address
                    </span>
                    <input
                      name="email"
                      type="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="your@email.com"
                      className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                    />
                  </label>
                </div>

                <section
                  aria-label="Fee breakdown"
                  className="w-full bg-light-surface-container rounded-md border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Base Dues
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                      {formatNairaFromKobo(breakdown.duesAmountKobo)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Platform Service Fee
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                      {formatNairaFromKobo(breakdown.platformFeeKobo)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-md">
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Gateway Fee
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                      {formatNairaFromKobo(breakdown.gatewayFeeKobo)}
                    </span>
                  </div>

                  <div className="border-t border-light-outline-variant pt-gutter-sm mt-gutter-xs flex items-center justify-between gap-gutter-md">
                    <span className="font-label text-label-lg text-light-on-surface">
                      Total to Pay
                    </span>
                    <span className="font-headline text-title-md text-light-on-surface tabular-nums">
                      {formatNairaFromKobo(breakdown.totalPaidKobo)}
                    </span>
                  </div>
                </section>

                <div className="flex flex-col gap-gutter-sm">
                  <button
                    type="submit"
                    className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md font-label text-label-lg active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm tabular-nums ${
                      isFormComplete
                        ? "bg-light-primary text-light-on-primary hover:bg-emerald-hover"
                        : "bg-light-surface-container-high text-light-on-surface-variant hover:bg-light-primary hover:text-light-on-primary"
                    }`}
                  >
                    <span>
                      {isFormComplete
                        ? `Review Details (${formatNairaFromKobo(breakdown.totalPaidKobo)})`
                        : "Fill all fields to continue"}
                    </span>
                    <span
                      className="material-symbols-outlined text-title-md"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </button>

                  <p className="inline-flex items-center justify-center gap-gutter-xs font-label text-label-sm text-light-on-surface-variant text-center">
                    <span
                      className="material-symbols-outlined text-label-md text-light-primary"
                      aria-hidden="true"
                    >
                      lock
                    </span>
                    <span>Secured split payment • Direct to association bank</span>
                  </p>
                </div>
              </form>
            </article>
          ) : (
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("form");
                  }}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
                >
                  <span
                    className="material-symbols-outlined text-label-lg"
                    aria-hidden="true"
                  >
                    arrow_back
                  </span>
                  <span>EDIT INFO</span>
                </button>
              </div>

              <header className="flex flex-col items-center text-center gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                  Verify Details
                </h1>
                <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                  Confirm your information is correct before paying.
                </p>
              </header>

              {error && (
                <div
                  role="alert"
                  className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm"
                >
                  {error}
                </div>
              )}

              <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant shadow-sm overflow-hidden">
                {/* Total Header */}
                <div className="bg-light-surface-container p-gutter-xl border-b border-light-outline-variant flex items-start justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">
                      Total Amount
                    </span>
                    <p className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                      {formatNairaFromKobo(breakdown.totalPaidKobo)}
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      Base Dues: {formatNairaFromKobo(breakdown.duesAmountKobo)} •
                      Platform Fee:{" "}
                      {formatNairaFromKobo(breakdown.platformFeeKobo)} • Gateway
                      Fee: {formatNairaFromKobo(breakdown.gatewayFeeKobo)}
                    </p>
                  </div>
                  <span
                    className="w-10 h-10 rounded-full bg-emerald-tint text-light-primary border border-light-primary-container inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      bolt
                    </span>
                  </span>
                </div>

                {/* Details Grid */}
                <dl className="p-gutter-xl flex flex-col gap-gutter-lg">
                  <div className="flex flex-col gap-gutter-xs pb-gutter-md border-b border-light-outline-variant">
                    <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Institution
                    </dt>
                    <dd className="font-label text-label-lg text-light-on-surface uppercase">
                      {institutionName.trim()}
                    </dd>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-lg pb-gutter-md border-b border-light-outline-variant">
                    <div className="flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                        Association / Due Type
                      </dt>
                      <dd className="font-label text-label-md text-light-on-surface">
                        {selectedAssociation.name}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                        Level
                      </dt>
                      <dd className="font-label text-label-md text-light-on-surface">
                        {activeLevelDue.level}
                      </dd>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs pb-gutter-md border-b border-light-outline-variant">
                    <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Session
                    </dt>
                    <dd className="font-label text-label-md text-light-on-surface tabular-nums">
                      {academicSession}
                    </dd>
                  </div>

                  <div className="grid grid-cols-2 gap-gutter-lg pb-gutter-md border-b border-light-outline-variant">
                    <div className="flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                        Student Name
                      </dt>
                      <dd className="font-label text-label-md text-light-on-surface">
                        {fullName.trim()}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                        Matric No.
                      </dt>
                      <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {matricNo.trim().toUpperCase()}
                      </dd>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <dt className="font-label text-label-sm text-light-on-surface-variant uppercase">
                      Email Address (For QR Receipt)
                    </dt>
                    <dd className="font-body text-body-md text-light-on-surface">
                      {email.trim()}
                    </dd>
                  </div>
                </dl>

                <div className="px-gutter-xl py-gutter-md bg-light-surface-container-low border-t border-light-outline-variant flex items-center gap-gutter-xs font-label text-label-sm text-light-primary">
                  <span
                    className="material-symbols-outlined text-label-md"
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <span>INSTANT CONFIRMATION ENABLED</span>
                </div>
              </article>

              <div className="flex flex-col items-center gap-gutter-md">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirmAndPay()}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm tabular-nums"
                >
                  <span>
                    {submitting
                      ? "Initializing Payment…"
                      : `Confirm & Pay ${formatNairaFromKobo(breakdown.totalPaidKobo)}`}
                  </span>
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setError(null);
                    setStep("form");
                  }}
                  className="font-label text-label-sm text-light-on-surface-variant hover:text-light-primary uppercase tracking-wider"
                >
                  Go back and change something
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
