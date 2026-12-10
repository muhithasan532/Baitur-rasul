import type { MetadataRoute } from "next";
import { LOCALES } from "@/i18n/config";
import { getSitemapData } from "@/server/content";
import { siteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const data = await getSitemapData();
  const fixed = ["/gallery", "/documents", "/contact", "/location", "/admission/apply", "/news", "/notices", "/events", "/programs"].map((p) => ({
    path: p,
    updatedAt: new Date(),
    locales: [...LOCALES],
  }));
  const all = [...data.pages, ...fixed, ...data.entries];
  const out: MetadataRoute.Sitemap = [];
  for (const item of all) {
    const languages = Object.fromEntries(item.locales.map((l) => [l, `${base}/${l}${item.path}`]));
    for (const l of item.locales) {
      out.push({ url: `${base}/${l}${item.path}`, lastModified: item.updatedAt, alternates: { languages } });
    }
  }
  return out;
}
