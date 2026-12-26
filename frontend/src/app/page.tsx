import Image from "next/image";
import Link from "next/link";
import { QrPreview } from "@/components/QrPreview";
import { QuickVerifyBar } from "@/components/QuickVerifyBar";
import { RevealOnScroll } from "@/components/RevealOnScroll";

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
      <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl h-20 flex items-center justify-between gap-gutter-lg">
          <Link
            href="/"
            className="flex items-center gap-gutter-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <span
              className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-primary text-light-on-primary shadow-sm"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined">school</span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
              EduPay
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-gutter-xl"
          >
            <a
              href="#features"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              How it works
            </a>
            <a
              href="#portals"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Portals
            </a>
            <Link
              href="/verify"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Find Receipt
            </Link>
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center bg-light-surface text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md px-4 py-2.5 font-label text-label-lg transition-colors duration-state-change"
            >
              Sign In
            </Link>
            <Link
              href="/checkout"
              className="inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary hover:bg-emerald-hover rounded-md px-5 py-2.5 font-label text-label-lg transition-colors duration-state-change shadow-sm"
            >
              Pay Dues
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="py-12 md:py-20">
          <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl lg:gap-12 items-center">
              {/* Hero Copy */}
              <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
                <span
                  role="status"
                  className="edupay-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container"
                >
                  <span
                    className="material-symbols-outlined text-label-lg text-light-primary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <span className="font-label text-label-sm">
                    Tertiary Institution Student Dues &amp; Split Settlement
                  </span>
                </span>

                <h1 className="edupay-fade-up edupay-delay-1 font-headline text-display-lg-mobile md:text-[52px] md:leading-[58px] md:tracking-[-1.2px] font-bold text-light-on-surface text-balance">
                  Stop standing{" "}
                  <span className="text-light-primary">in queues.</span>
                </h1>

                <p className="edupay-fade-up edupay-delay-2 font-body text-body-md md:text-[17px] md:leading-[26px] text-light-on-surface-variant max-w-prose text-pretty">
                  Pay your tertiary institution dues from your phone. SUG fees,
                  faculty dues, and departmental payments—settled directly to
                  your association&apos;s bank account with an instant
                  QR-verified receipt.
                </p>

                <div className="edupay-fade-up edupay-delay-3 flex flex-wrap items-center gap-gutter-md pt-1">
                  <Link
                    href="/checkout"
                    className="inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary hover:bg-emerald-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 rounded-md px-6 py-3.5 font-label text-label-lg transition-all duration-state-change shadow-sm"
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
                    className="inline-flex items-center justify-center gap-2 bg-light-surface text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md px-6 py-3.5 font-label text-label-lg transition-colors duration-state-change"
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

                {/* Grounded Trust Metrics */}
                <div className="edupay-fade-up edupay-delay-4 w-full pt-6 mt-2 border-t border-light-outline-variant grid grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Settlement
                    </span>
                    <span className="font-headline text-title-md text-light-on-surface tabular-nums">
                      100% Direct Split
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Clearance
                    </span>
                    <span className="font-headline text-title-md text-light-on-surface">
                      Instant QR PDF
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      Precision
                    </span>
                    <span className="font-headline text-title-md text-light-primary tabular-nums">
                      Kobo-Safe Math
                    </span>
                  </div>
                </div>
              </div>

              {/* Hero Visual: Campus Photography + Floating Sample Receipt */}
              <div className="edupay-fade-up edupay-delay-2 lg:col-span-6 relative">
                <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-light-surface-container shadow-md">
                  <Image
                    src="/images/image_1.png"
                    alt="Nigerian university student paying dues on smartphone on campus"
                    width={1200}
                    height={800}
                    priority
                    className="w-full h-72 md:h-96 object-cover"
                  />
                </div>

                <article className="mt-gutter-md lg:mt-0 lg:relative lg:-mt-24 lg:mx-6 bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-lg flex flex-col gap-4 transition-transform duration-300 hover:-translate-y-1">
                  <header className="flex items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Sample Digital Receipt
                      </span>
                      <h2 className="font-headline text-headline-md text-light-on-surface">
                        NACOSS Dues Clearance
                      </h2>
                    </div>
                    <span
                      role="status"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container shrink-0"
                    >
                      <span
                        className="material-symbols-outlined text-label-lg text-light-primary"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        verified
                      </span>
                      <span className="font-label text-label-sm">
                        VERIFIED PAID
                      </span>
                    </span>
                  </header>

                  <div className="bg-light-surface-container border border-light-outline-variant rounded-md p-4 flex items-center justify-between gap-gutter-md">
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        Reference ID
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        EDP-2026-8F3A19C2
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                        Matric: 2345 • 200L
                      </span>
                    </div>
                    <QrPreview />
                  </div>

                  <div className="flex flex-col gap-2 pt-1">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Base Dues (To Association)
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        ₦5,000.00
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        Service &amp; Gateway Fees
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                        ₦380.71
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 pt-3 border-t border-light-outline-variant">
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
            </div>
          </div>
        </section>

        {/* 1-Click Receipt Verification Bar */}
        <section
          id="verify"
          className="py-10 bg-light-surface border-y border-light-outline-variant"
        >
          <RevealOnScroll className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  1-Click Receipt Verification
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Confirm clearance status instantly by Reference ID or Matric
                  Number.
                </p>
              </div>

              <QuickVerifyBar />
            </div>
          </RevealOnScroll>
        </section>

        {/* Features Section (Editorial Bento Grid with Photography) */}
        <section id="features" className="py-16 md:py-20">
          <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl">
            <RevealOnScroll className="max-w-2xl mb-12 flex flex-col gap-3">
              <h2 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                Built for Nigerian campuses
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Everything students and associations need to collect, verify,
                and reconcile dues without bank teller queues or manual
                spreadsheets.
              </p>
            </RevealOnScroll>

            {/* Top Featured Bento Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg mb-gutter-lg">
              <RevealOnScroll className="lg:col-span-7" delayMs={60}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden shadow-sm flex flex-col transition-all duration-200 hover:shadow-md">
                  <Image
                    src="/images/image_2.png"
                    alt="Student completing university dues payment on mobile phone at campus desk"
                    width={1200}
                    height={700}
                    className="w-full h-64 object-cover"
                  />
                  <div className="p-6 md:p-8 flex flex-col gap-4 flex-1 justify-between">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                          <span
                            className="material-symbols-outlined"
                            aria-hidden="true"
                          >
                            account_balance
                          </span>
                        </span>
                        <h3 className="font-headline text-headline-md text-light-on-surface">
                          Direct Split Settlement
                        </h3>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
                        Dues route straight to each association&apos;s verified
                        NUBAN bank account—no manual escrow or onward transfers.
                        Base dues, platform service fee, and gateway fee are
                        calculated upfront with Kobo-exact math.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-sm pt-2">
                      <span className="px-3 py-1 rounded-full bg-light-surface-container border border-light-outline-variant font-label text-label-sm text-light-on-surface">
                        Verified NUBAN Subaccounts
                      </span>
                      <span className="px-3 py-1 rounded-full bg-light-surface-container border border-light-outline-variant font-label text-label-sm text-light-on-surface">
                        Kobo-Exact Split
                      </span>
                    </div>
                  </div>
                </article>
              </RevealOnScroll>

              {/* Stacked Right Features */}
              <div className="lg:col-span-5 grid grid-cols-1 gap-gutter-lg">
                <RevealOnScroll delayMs={120}>
                  <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          calculate
                        </span>
                      </span>
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        Transparent Fee Breakdown
                      </h3>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      See Base Dues, Platform Service Fee, and Gateway Fee
                      clearly before paying—zero hidden surcharges at checkout.
                    </p>
                  </article>
                </RevealOnScroll>

                <RevealOnScroll delayMs={180}>
                  <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          qr_code_2
                        </span>
                      </span>
                      <h3 className="font-headline text-title-md text-light-on-surface">
                        Instant QR PDF Receipts
                      </h3>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Download your official QR-coded PDF receipt immediately
                      after payment and receive a backup copy by email.
                    </p>
                  </article>
                </RevealOnScroll>
              </div>
            </div>

            {/* Bottom 3-Column Feature Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <RevealOnScroll delayMs={80}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      verified
                    </span>
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    1-Click Receipt Verification
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    Scan the receipt QR code or search by Matric No or Reference
                    ID to confirm clearance status in seconds.
                  </p>
                </article>
              </RevealOnScroll>

              <RevealOnScroll delayMs={150}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      table_view
                    </span>
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    Executive Clearance Portal
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    Association executives can filter cleared students by level
                    or session and export Excel-ready CSV lists.
                  </p>
                </article>
              </RevealOnScroll>

              <RevealOnScroll delayMs={220}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      credit_card
                    </span>
                  </span>
                  <h3 className="font-headline text-title-md text-light-on-surface">
                    24/7 Card, Transfer &amp; USSD
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                    Pay from your phone anytime—no bank teller queues, no paper
                    receipts, and no office-hour limits.
                  </p>
                </article>
              </RevealOnScroll>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="py-16 md:py-20 bg-light-surface border-y border-light-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl">
            <RevealOnScroll className="max-w-2xl mb-12 flex flex-col gap-3">
              <h2 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface">
                How it works
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Three steps. Thirty seconds. Zero stress.
              </p>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {STEPS.map((step, index) => (
                <RevealOnScroll key={step.number} delayMs={index * 90}>
                  <div className="h-full bg-light-background border border-light-outline-variant rounded-lg p-6 md:p-8 flex flex-col gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-emerald-tint text-light-primary border border-light-primary-container font-mono text-mono-md">
                      {step.number}
                    </span>
                    <h3 className="font-headline text-title-md text-light-on-surface">
                      {step.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      {step.description}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>

        {/* Portals Section (with Executive Photography) */}
        <section id="portals" className="py-16 md:py-20">
          <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl">
            <RevealOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center mb-12">
              <div className="lg:col-span-6 flex flex-col gap-3">
                <h2 className="font-headline text-display-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                  Jump to your portal
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  Dedicated flows for students paying dues, association
                  executives reconciling clearance, and platform administrators
                  managing verified NUBAN subaccounts.
                </p>
              </div>
              <div className="lg:col-span-6">
                <div className="rounded-xl overflow-hidden border border-light-outline-variant bg-light-surface-container shadow-sm">
                  <Image
                    src="/images/image_3.png"
                    alt="Nigerian university student association executives reviewing digital clearance records on a laptop"
                    width={1200}
                    height={700}
                    className="w-full h-64 object-cover"
                  />
                </div>
              </div>
            </RevealOnScroll>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <RevealOnScroll delayMs={60}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          payments
                        </span>
                      </span>
                      <h3 className="font-headline text-headline-md text-light-on-surface">
                        Students
                      </h3>
                    </header>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Pay your session dues online with an itemized fee
                      breakdown and instant QR receipt.
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-light-outline-variant">
                    <Link
                      href="/checkout"
                      className="inline-flex items-center gap-2 font-label text-label-lg text-light-primary hover:underline"
                    >
                      <span>Go to Student Checkout</span>
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </Link>
                  </footer>
                </article>
              </RevealOnScroll>

              <RevealOnScroll delayMs={140}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container text-light-on-surface">
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          visibility
                        </span>
                      </span>
                      <h3 className="font-headline text-headline-md text-light-on-surface">
                        Association Executives
                      </h3>
                    </header>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Search cleared students in real time and export
                      Excel-ready CSV clearance lists.
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-light-outline-variant">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 font-label text-label-lg text-light-primary hover:underline"
                    >
                      <span>Association Sign In</span>
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </Link>
                  </footer>
                </article>
              </RevealOnScroll>

              <RevealOnScroll delayMs={220}>
                <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-6 shadow-sm flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex flex-col gap-3">
                    <header className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-emerald-tint text-light-primary">
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          admin_panel_settings
                        </span>
                      </span>
                      <h3 className="font-headline text-headline-md text-light-on-surface">
                        Super Admin
                      </h3>
                    </header>
                    <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                      Onboard associations with verified NUBAN subaccounts and
                      monitor volume limits.
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-light-outline-variant">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 font-label text-label-lg text-light-primary hover:underline"
                    >
                      <span>Super Admin Sign In</span>
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                    </Link>
                  </footer>
                </article>
              </RevealOnScroll>
            </div>
          </div>
        </section>

        {/* Bottom CTA Band */}
        <section className="bg-light-primary text-light-on-primary py-14 md:py-16">
          <RevealOnScroll className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
            <div className="flex flex-col gap-2 max-w-2xl">
              <h2 className="font-headline text-headline-lg md:text-display-lg-mobile text-light-on-primary text-balance">
                Ready to skip the queue?
              </h2>
              <p className="font-body text-body-md text-light-primary-container text-pretty">
                Pay your SUG, Faculty, or Departmental dues online and get your
                QR-verified receipt immediately.
              </p>
            </div>

            <Link
              href="/checkout"
              className="inline-flex items-center justify-center gap-2 bg-light-surface text-light-primary hover:bg-emerald-tint rounded-md px-7 py-4 font-label text-label-lg transition-colors duration-state-change shrink-0 shadow-sm"
            >
              <span>Pay your dues now</span>
              <span
                className="material-symbols-outlined text-title-md"
                aria-hidden="true"
              >
                arrow_forward
              </span>
            </Link>
          </RevealOnScroll>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-navy text-light-surface py-10">
        <div className="max-w-7xl mx-auto px-page-margin md:px-gutter-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-light-primary text-light-on-primary"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">
                school
              </span>
            </span>
            <span className="font-body text-body-sm text-light-surface-container-high">
              © 2026 EduPay • Tertiary Institution Student Dues &amp; Split
              Settlement
            </span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-gutter-lg"
          >
            <Link
              href="/checkout"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface transition-colors duration-state-change"
            >
              Pay Dues
            </Link>
            <Link
              href="/verify"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface transition-colors duration-state-change"
            >
              Verify Receipt
            </Link>
            <Link
              href="/login"
              className="font-label text-label-md text-light-surface-container-high hover:text-light-surface transition-colors duration-state-change"
            >
              Portal Sign In
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
