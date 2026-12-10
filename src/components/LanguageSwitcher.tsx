"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  locale,
  label,
  cookieName = "br-locale",
  className,
  onNavigate,
  iconOnly = false,
}: {
  locale: Locale;
  label: string;
  cookieName?: string;
  className?: string;
  onNavigate?: () => void;
  iconOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choose(l: Locale) {
    setOpen(false);
    onNavigate?.();
    document.cookie = `${cookieName}=${l}; path=/; max-age=31536000; samesite=lax`;
    if (l === locale) return;
    // Keep the visitor on the equivalent page (same path, query and hash) in the new language.
    const rest = pathname.replace(/^\/(bn|en|ar)(?=\/|$)/, "");
    router.push(`/${l}${rest}${window.location.search}${window.location.hash}`);
  }

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          "inline-flex items-center justify-center rounded-full border border-line bg-surface/70 font-medium text-fg transition-colors hover:border-accent hover:text-brand",
          iconOnly ? "size-10" : "h-9 gap-1.5 px-3 text-sm",
        )}
      >
        <Globe className={cn("size-[18px]", !iconOnly && "size-4 text-brand")} aria-hidden />
        {!iconOnly && (
          <>
            <span lang={locale}>{LOCALE_META[locale].name}</span>
            <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
          </>
        )}
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute end-0 top-full z-50 mt-2 min-w-40 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-card"
        >
          {LOCALES.map((l) => (
            <li key={l} role="option" aria-selected={l === locale}>
              <button
                type="button"
                lang={l}
                dir={LOCALE_META[l].dir}
                onClick={() => choose(l)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-start text-sm hover:bg-brand-soft",
                  l === locale && "font-semibold text-brand",
                )}
              >
                {LOCALE_META[l].name}
                {l === locale && <Check className="size-4" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
