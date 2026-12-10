"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { cn } from "@/lib/utils";

type Img = { id: number; url: string; alt: string; caption: string; categoryId: number | null; isDemo: boolean };

export function GalleryGrid({ images, categories, filterable = true }: { images: Img[]; categories: { id: number; title: string }[]; filterable?: boolean }) {
  const { dict, locale } = useI18n();
  const [cat, setCat] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const rtl = locale === "ar";
  const shown = cat === null ? images : images.filter((i) => i.categoryId === cat);

  const move = useCallback(
    (d: number) => setOpen((i) => (i === null ? i : (i + d + shown.length) % shown.length)),
    [shown.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") move(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") move(rtl ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, move, rtl]);

  const cur = open !== null ? shown[open] : null;
  const chip = (active: boolean) =>
    cn("rounded-full border px-5 py-2 text-sm font-semibold transition-colors", active ? "border-brand bg-brand text-brand-fg" : "border-line bg-surface hover:border-accent");

  return (
    <div>
      {filterable && categories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={dict.lists.gallery}>
          <button type="button" className={chip(cat === null)} onClick={() => setCat(null)} aria-pressed={cat === null}>
            {dict.lists.all}
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" className={chip(cat === c.id)} onClick={() => setCat(c.id)} aria-pressed={cat === c.id}>
              {c.title}
            </button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="text-muted">{dict.lists.none}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {shown.map((img, i) => (
            <li key={img.id}>
              <button type="button" onClick={() => setOpen(i)} className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-card transition-colors hover:border-accent">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt={img.alt} loading="lazy" decoding="async" width={600} height={450} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                                  {img.isDemo && <span className="absolute start-2 top-2 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-medium text-white">{dict.common.demoImage}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {cur && (
        <div role="dialog" aria-modal="true" aria-label={cur.alt} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={() => setOpen(null)}>
          <button type="button" aria-label={dict.common.close} onClick={() => setOpen(null)} className="absolute end-4 top-4 grid size-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <X className="size-5" />
          </button>
          <button type="button" aria-label={dict.common.previous} onClick={(e) => { e.stopPropagation(); move(-1); }} className="absolute start-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <ChevronLeft className="size-6 rtl:rotate-180" />
          </button>
          <button type="button" aria-label={dict.common.next} onClick={(e) => { e.stopPropagation(); move(1); }} className="absolute end-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <ChevronRight className="size-6 rtl:rotate-180" />
          </button>
          <figure className="max-h-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cur.url} alt={cur.alt} className="max-h-[80dvh] w-auto rounded-lg object-contain" />
            <figcaption className="mt-3 text-center text-sm text-white/90">
              {cur.caption || cur.alt}
              {cur.isDemo && <span className="ms-2 rounded bg-white/15 px-2 py-0.5 text-xs">{dict.common.demoImage}</span>}
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
