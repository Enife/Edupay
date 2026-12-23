"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearAuthSession } from "@/lib/api";

interface PublicTopBarProps {
  variant: "public";
  activeRoute?: "checkout" | "verify";
}

interface PortalTopBarProps {
  variant: "portal";
  brandTitle?: string;
  badgeText: string;
  badgeIcon: string;
  badgeMono?: boolean;
  maxWidthClass?: "max-w-6xl" | "max-w-7xl";
}

type TopBarProps = PublicTopBarProps | PortalTopBarProps;

export function TopBar(props: TopBarProps) {
  const router = useRouter();

  if (props.variant === "public") {
    const isVerify = props.activeRoute === "verify";
    return (
      <header className="w-full bg-light-surface border-b border-light-outline-variant">
        <div className="w-full max-w-[480px] mx-auto px-page-margin py-gutter-md flex items-center justify-between">
          <Link
            href="/checkout"
            className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary shadow-sm"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">school</span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
              EduPay
            </span>
          </Link>

          <Link
            href="/verify"
            aria-current={isVerify ? "page" : undefined}
            className={
              isVerify
                ? "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-emerald-tint text-on-emerald-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
                : "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
            }
          >
            <span
              className="material-symbols-outlined text-label-lg text-light-primary"
              aria-hidden="true"
            >
              qr_code_scanner
            </span>
            <span className="font-label text-label-md">Verify Receipt</span>
          </Link>
        </div>
      </header>
    );
  }

  const maxWidth = props.maxWidthClass ?? "max-w-6xl";

  return (
    <header className="w-full bg-light-surface border-b border-light-outline-variant">
      <div
        className={`w-full ${maxWidth} mx-auto px-page-margin md:px-gutter-xl py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md`}
      >
        <div className="flex flex-wrap items-center gap-gutter-md">
          <Link
            href="/checkout"
            className="inline-flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm"
          >
            <span
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-primary text-light-on-primary shadow-sm"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-md">school</span>
            </span>
            <span className="font-headline text-headline-md text-light-on-surface tracking-tight">
              {props.brandTitle ?? "EduPay"}
            </span>
          </Link>

          <span
            role="status"
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-emerald-tint text-on-emerald-tint border border-light-primary-container ${
              props.badgeMono ? "font-mono" : "font-label"
            } text-label-sm`}
          >
            <span
              className="material-symbols-outlined text-label-md text-light-primary"
              aria-hidden="true"
            >
              {props.badgeIcon}
            </span>
            <span>{props.badgeText}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            clearAuthSession();
            router.push("/");
          }}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-surface border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change ease-state-change"
        >
          <span
            className="material-symbols-outlined text-label-lg text-light-on-surface-variant"
            aria-hidden="true"
          >
            logout
          </span>
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
