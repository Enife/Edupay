"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function QuickVerifyBar() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/verify");
      return;
    }
    router.push(`/verify?query=${encodeURIComponent(trimmed)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm w-full lg:w-auto"
      role="search"
    >
      <label htmlFor="landing-receipt-query" className="sr-only">
        Reference ID or Matric Number
      </label>
      <input
        id="landing-receipt-query"
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. EDP-2026-8F3A19C2 or 2345"
        className="w-full sm:w-72 rounded-md border border-light-outline-variant bg-light-surface px-4 py-3 font-mono text-mono-md text-light-on-surface placeholder:font-body placeholder:text-body-sm placeholder:text-slate-subtle focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-state-change"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 bg-light-primary text-light-on-primary hover:bg-emerald-hover active:scale-[0.99] rounded-md px-6 py-3 font-label text-label-lg transition-all duration-state-change cursor-pointer shrink-0 shadow-sm"
      >
        <span
          className="material-symbols-outlined text-title-md"
          aria-hidden="true"
        >
          search
        </span>
        <span>Check Clearance</span>
      </button>
    </form>
  );
}
