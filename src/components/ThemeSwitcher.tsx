"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Mode = "light" | "dark" | "system";

function apply(mode: Mode) {
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

/**
 * Theme control. `toggle` shows one round button that flips light/dark (public header);
 * `segmented` shows light/dark/system (admin panel). Storage keys keep the public website
 * preference and the admin panel preference independent of each other.
 */
export function ThemeSwitcher({
  storageKey,
  defaultMode,
  labels,
  className,
  variant = "segmented",
}: {
  storageKey: string;
  defaultMode: Mode;
  labels: { theme: string; light: string; dark: string; system?: string };
  className?: string;
  variant?: "segmented" | "toggle";
}) {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    const initial: Mode = saved === "light" || saved === "dark" || saved === "system" ? saved : defaultMode;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(initial);
  }, [storageKey, defaultMode]);

  useEffect(() => {
    if (!mode) return;
    apply(mode);
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mode]);

  function choose(m: Mode) {
    localStorage.setItem(storageKey, m);
    setMode(m);
  }

  const isDark = mode === "dark";

  if (variant === "toggle") {
    return (
      <button
        type="button"
        onClick={() => choose(isDark ? "light" : "dark")}
        aria-label={isDark ? labels.light : labels.dark}
        title={isDark ? labels.light : labels.dark}
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface/70 text-fg transition-colors hover:border-accent hover:text-brand",
          className,
        )}
      >
        {isDark ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
      </button>
    );
  }

  const items: { m: Mode; label: string; Icon: typeof Sun }[] = [
    { m: "light", label: labels.light, Icon: Sun },
    { m: "dark", label: labels.dark, Icon: Moon },
  ];
  if (labels.system) items.push({ m: "system", label: labels.system, Icon: Monitor });

  return (
    <div role="group" aria-label={labels.theme} className={cn("inline-flex rounded-full border border-line bg-surface p-0.5", className)}>
      {items.map(({ m, label, Icon }) => (
        <button
          key={m}
          type="button"
          onClick={() => choose(m)}
          aria-pressed={mode === m}
          aria-label={label}
          title={label}
          className={cn(
            "grid size-8 place-items-center rounded-full text-muted transition-colors hover:text-fg",
            mode === m && "bg-brand text-brand-fg hover:text-brand-fg",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}
