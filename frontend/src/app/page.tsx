import Link from "next/link";
import { QrPreview } from "@/components/QrPreview";

const FEATURES = [
  {
    icon: "account_balance",
    title: "Direct Split Settlement",
    description:
      "Dues route straight to each association's verified bank account—no manual escrow or onward transfers.",
  },
  {
    icon: "calculate",
    title: "Transparent Fee Breakdown",
    description:
      "See Base Dues, Platform Service Fee, and Gateway Fee upfront before paying, with Kobo-exact math.",
  },
  {
    icon: "qr_code_2",
    title: "Instant QR PDF Receipts",
    description:
      "Download your official QR-coded PDF receipt immediately after payment and receive a copy by email.",
  },
  {
    icon: "verified",
    title: "1-Click Receipt Verification",
    description:
      "Scan the receipt QR code or search by Matric No / Reference ID on /verify to confirm clearance status.",
  },
  {
    icon: "table_view",
    title: "Executive Clearance Portal",
    description:
      "Association executives can filter cleared students by level or session and export Excel-ready CSV lists.",
  },
  {
    icon: "credit_card",
    title: "24/7 Card, Transfer & USSD",
    description:
      "Pay from your phone anytime—no bank teller queues, no paper receipts, and no office-hour limits.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Pick your association",
    description:
      "Select your SUG, Faculty, or Departmental association and enter your Matric No, Name, Email, and Level.",
  },
  {
    number: "02",
    title: "Complete split payment",
    description:
      "Review the exact fee breakdown and pay securely with Card, Bank Transfer, or USSD.",
  },
  {
    number: "03",
    title: "Get cleared instantly",
    description:
      "Download your QR-coded PDF receipt immediately—your association sees your payment in real time.",
  },
];

export default function EduPayLandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-light-background text-light-on-background">
      {/* Top Navigation */}
      <header className="w-full bg-light-surface border-b border-light-outline-variant sticky top-0 z-20">
        <div className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
          <Link
            href="/"
            className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary shadow-sm"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">
                school
              </span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
              EduPay
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-gutter-lg"
          >
            <a
              href="#features"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change"
            >
              Features
            </a>
            <a
              href="#how"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change"
            >
              How it works
            </a>
            <a
              href="#portals"
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change"
            >
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <Link
              href="/verify"
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded font-label text-label-md text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
            >
              Find Receipt
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center px-gutter-md py-gutter-sm rounded-md border border-light-outline-variant bg-light-surface font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
            >
              Sign In
            </Link>
            <Link
              href="/checkout"
              className="inline-flex items-center px-gutter-md py-gutter-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-emerald-hover transition-colors duration-state-change ease-state-change shadow-sm"
            >
              Pay Dues
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
            <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm">
              <span
                className="material-symbols-outlined text-label-md text-light-primary"
                aria-hidden="true"
              >
                verified_user
              </span>
              <span>University Student Dues &amp; Split Settlement</span>
            </span>

            <h1 className="font-headline text-display-lg-mobile md:text-[44px] md:leading-[50px] md:tracking-[-0.75px] font-bold text-light-on-surface text-balance">
              Stop standing{" "}
              <span className="text-light-primary">in queues.</span>
            </h1>

            <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-xl">
              Pay your university dues from your phone. SUG fees, faculty dues,
              and departmental payments—settled directly to your association&apos;s
              bank account with an instant QR-verified receipt.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <Link
                href="/checkout"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover transition-colors duration-state-change ease-state-change shadow-sm"
              >
                <span>Start Payment</span>
                <span
                  className="material-symbols-outlined text-title-md"
                  aria-hidden="true"
                >
                  arrow_forward
                </span>
              </Link>

              <Link
                href="/verify"
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
              >
                <span
                  className="material-symbols-outlined text-title-md text-light-primary"
                  aria-hidden="true"
                >
                  qr_code_scanner
                </span>
                <span>Verify Receipt</span>
              </Link>
            </div>

            {/* Hero Trust Strip */}
            <dl className="grid grid-cols-3 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant w-full max-w-lg">
              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-body text-body-sm text-light-on-surface-variant">
                  Settlement
                </dt>
                <dd className="font-headline text-title-md text-light-on-surface">
                  100% Direct Split
                </dd>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-body text-body-sm text-light-on-surface-variant">
                  Clearance
                </dt>
                <dd className="font-headline text-title-md text-light-on-surface">
                  Instant QR PDF
                </dd>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <dt className="font-body text-body-sm text-light-on-surface-variant">
                  Precision
                </dt>
                <dd className="font-headline text-title-md text-light-primary">
                  Kobo-Safe
                </dd>
              </div>
            </dl>
          </div>

          {/* Right-side Receipt Preview Card */}
          <div className="lg:col-span-5">
            <article className="w-full max-w-[440px] mx-auto bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
              <header className="flex items-start justify-between gap-gutter-md pb-gutter-md border-b border-light-outline-variant">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Sample Digital Receipt
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    NACOSS Dues Clearance
                  </h2>
                </div>
                <span className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container font-label text-label-sm">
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

              <div className="flex items-center justify-between gap-gutter-md bg-light-surface-container rounded-md border border-light-outline-variant p-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Reference ID
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    EDP-2026-8F3A19C2
                  </span>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    2345 • 200L
                  </span>
                </div>
                <QrPreview />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Base Dues (To Association)
                  </span>
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">
                    ₦5,000.00
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Service &amp; Gateway Fees
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    ₦380.71
                  </span>
                </div>
                <div className="border-t border-light-outline-variant pt-gutter-sm mt-gutter-xs flex items-center justify-between">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Total Paid
                  </span>
                  <span className="font-headline text-title-md text-light-primary tabular-nums">
                    ₦5,380.71
                  </span>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Features Grid */}
        <section
          id="features"
          className="w-full bg-light-surface border-y border-light-outline-variant"
        >
          <div className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-14 flex flex-col gap-gutter-xl">
            <header className="flex flex-col gap-gutter-xs max-w-2xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Built for Nigerian campuses
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Everything students and associations need to collect, verify, and
                reconcile dues without stress.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
              {FEATURES.map((feat) => (
                <article
                  key={feat.title}
                  className="bg-light-background rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-sm"
                >
                  <span
                    className="w-10 h-10 rounded-md bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      {feat.icon}
                    </span>
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface pt-gutter-xs">
                    {feat.title}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {feat.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how"
          className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-14 flex flex-col gap-gutter-xl"
        >
          <header className="flex flex-col gap-gutter-xs max-w-2xl">
            <h2 className="font-headline text-headline-lg text-light-on-surface">
              How it works
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Three steps. Thirty seconds. Zero stress.
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {STEPS.map((step) => (
              <article
                key={step.number}
                className="bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-md"
              >
                <span className="font-mono text-headline-md text-light-primary">
                  {step.number}
                </span>
                <h3 className="font-headline text-title-md text-light-on-surface">
                  {step.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Portals Overview */}
        <section
          id="portals"
          className="w-full bg-light-surface border-t border-light-outline-variant"
        >
          <div className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-14 flex flex-col gap-gutter-xl">
            <header className="flex flex-col gap-gutter-xs max-w-2xl">
              <h2 className="font-headline text-headline-lg text-light-on-surface">
                Jump to your portal
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Dedicated flows for students, association executives, and platform
                administrators.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <article className="bg-light-background rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div className="flex flex-col gap-gutter-sm">
                  <span
                    className="w-10 h-10 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      payments
                    </span>
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Students
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Pay your session dues online with an itemized fee breakdown and
                    instant QR receipt.
                  </p>
                </div>
                <Link
                  href="/checkout"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline"
                >
                  <span>Go to Student Checkout</span>
                  <span
                    className="material-symbols-outlined text-label-lg"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              </article>

              <article className="bg-light-background rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div className="flex flex-col gap-gutter-sm">
                  <span
                    className="w-10 h-10 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      visibility
                    </span>
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Association Executives
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Search cleared students in real time and export Excel-ready CSV
                    clearance lists.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline"
                >
                  <span>Association Sign In</span>
                  <span
                    className="material-symbols-outlined text-label-lg"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              </article>

              <article className="bg-light-background rounded-lg border border-light-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-lg">
                <div className="flex flex-col gap-gutter-sm">
                  <span
                    className="w-10 h-10 rounded bg-emerald-tint text-light-primary inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="material-symbols-outlined text-title-md">
                      admin_panel_settings
                    </span>
                  </span>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Super Admin
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Onboard associations with verified NUBAN subaccounts and monitor
                    volume limits.
                  </p>
                </div>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline"
                >
                  <span>Super Admin Sign In</span>
                  <span
                    className="material-symbols-outlined text-label-lg"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* Bottom CTA Banner */}
        <section className="w-full bg-light-primary text-light-on-primary">
          <div className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-section md:py-14 flex flex-col md:flex-row md:items-center justify-between gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xs max-w-xl">
              <h2 className="font-headline text-headline-lg md:text-display-lg-mobile text-light-on-primary">
                Ready to skip the queue?
              </h2>
              <p className="font-body text-body-md text-light-primary-container">
                Pay your SUG, Faculty, or Departmental dues online and get your
                QR-verified receipt immediately.
              </p>
            </div>
            <Link
              href="/checkout"
              className="shrink-0 inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-surface text-light-primary font-label text-label-lg hover:bg-emerald-tint transition-colors duration-state-change ease-state-change shadow-sm"
            >
              <span>Pay your dues now</span>
              <span
                className="material-symbols-outlined text-title-md"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-slate-navy text-light-surface">
        <div className="w-full max-w-6xl mx-auto px-page-margin md:px-gutter-xl py-gutter-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <div className="inline-flex items-center gap-gutter-sm">
              <span
                className="inline-flex items-center justify-center w-7 h-7 rounded bg-light-primary text-light-on-primary"
                aria-hidden="true"
              >
                <span className="material-symbols-outlined text-label-lg">
                  school
                </span>
              </span>
              <span className="font-headline text-title-md">EduPay</span>
            </div>
            <p className="font-body text-body-sm text-light-outline">
              © 2026 EduPay • University Student Dues &amp; Split Settlement
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-lg">
            <Link
              href="/checkout"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface"
            >
              Pay Dues
            </Link>
            <Link
              href="/verify"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface"
            >
              Verify Receipt
            </Link>
            <Link
              href="/login"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface"
            >
              Portal Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
