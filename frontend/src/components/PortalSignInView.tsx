"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginPortal } from "@/lib/api";
import type { UserRole } from "@/types/edupay";

export function PortalSignInView() {
  const router = useRouter();
  const [portalRole, setPortalRole] = useState<UserRole>("EXECUTIVE");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginPortal(email.trim(), password, portalRole);
      if (res.user.role === "SUPER_ADMIN") {
        router.push("/admin");
      } else {
        router.push("/executive");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center px-page-margin py-gutter-xl">
      <main className="w-full max-w-[420px] mx-auto flex flex-col items-center gap-gutter-xl">
        <Link
          href="/checkout"
          className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
        >
          <span
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-light-primary text-light-on-primary shadow-sm"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined text-headline-md">
              school
            </span>
          </span>
          <span className="font-headline text-headline-lg text-light-on-surface tracking-tight">
            EduPay
          </span>
        </Link>

        <article className="w-full bg-light-surface rounded-lg border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-xl">
          <header className="flex flex-col gap-gutter-xs text-center">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Portal Sign In
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              Sign in as an Association or Super Admin
            </p>
          </header>

          {/* Role Selector: Associations vs Super Admin */}
          <div
            role="tablist"
            aria-label="Account type"
            className="grid grid-cols-2 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container border border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portalRole === "EXECUTIVE"}
              onClick={() => setPortalRole("EXECUTIVE")}
              className={
                portalRole === "EXECUTIVE"
                  ? "px-gutter-md py-gutter-sm rounded bg-light-surface text-light-on-surface font-label text-label-md shadow-sm transition-colors duration-state-change ease-state-change"
                  : "px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md transition-colors duration-state-change ease-state-change"
              }
            >
              Association
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portalRole === "SUPER_ADMIN"}
              onClick={() => setPortalRole("SUPER_ADMIN")}
              className={
                portalRole === "SUPER_ADMIN"
                  ? "px-gutter-md py-gutter-sm rounded bg-light-surface text-light-on-surface font-label text-label-md shadow-sm transition-colors duration-state-change ease-state-change"
                  : "px-gutter-md py-gutter-sm rounded text-light-on-surface-variant hover:text-light-on-surface font-label text-label-md transition-colors duration-state-change ease-state-change"
              }
            >
              Super Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg" noValidate>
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
                {portalRole === "SUPER_ADMIN"
                  ? "Super Admin Email"
                  : "Association Email"}
              </span>
              <input
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  portalRole === "SUPER_ADMIN"
                    ? "admin@edupay.ng"
                    : "association@edupay.ng"
                }
                className="w-full px-gutter-md py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
              />
            </label>

            <div className="flex flex-col gap-gutter-xs w-full">
              <label
                htmlFor="admin-password"
                className="font-label text-label-md text-light-on-surface"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-gutter-md pr-11 py-gutter-md rounded border border-light-outline-variant bg-light-surface font-body text-body-md text-light-on-surface placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change ease-state-change"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    aria-hidden="true"
                  >
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-emerald-hover active:scale-[0.99] disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change ease-state-change shadow-sm"
            >
              <span>
                {submitting
                  ? "Signing In…"
                  : portalRole === "SUPER_ADMIN"
                  ? "Sign In to Super Admin"
                  : "Sign In to Association Portal"}
              </span>
            </button>
          </form>
        </article>

        <div className="flex items-center gap-gutter-lg">
          <Link
            href="/checkout"
            className="font-label text-label-md text-light-primary hover:underline transition-colors duration-state-change ease-state-change"
          >
            Student Checkout
          </Link>
          <span className="text-light-outline-variant" aria-hidden="true">•</span>
          <Link
            href="/verify"
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change"
          >
            Verify Receipt
          </Link>
        </div>
      </main>
    </div>
  );
}
