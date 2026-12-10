import { cache } from "react";
import { db } from "@/db";
import { siteSettings, type LocalizedText } from "@/db/schema";
import { DEFAULT_DATE_SETTINGS, type DateSettings } from "@/lib/datetime";
import { ensureBootstrap } from "./bootstrap";

export type SiteSettings = {
  site: {
    name: LocalizedText;
    tagline: LocalizedText;
    logoUrl: string;
    logoDarkUrl: string;
    faviconUrl: string;
    ogImage: string;
  };
  contact: {
    phone: string;
    phone2: string;
    whatsapp: string;
    email: string;
    website: string;
    address: LocalizedText;
    head: LocalizedText;
    directions: LocalizedText;
  };
  social: { facebook: string; youtube: string; twitter: string; instagram: string };
  map: { provider: "osm"; lat: number | null; lng: number | null; zoom: number; label: LocalizedText };
  datetime: DateSettings;
  theme: {
    defaultMode: "light" | "dark" | "system";
    light: { primary: string; accent: string };
    dark: { primary: string; accent: string };
    headerStyle: "surface" | "brand";
    footerStyle: "surface" | "brand";
  };
  admission: { open: boolean };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  site: {
    name: {
      bn: "বাইতুর রাসূল ﷺ মাদরাসা",
      en: "Baitur Rasul ﷺ Madrasa",
      ar: "مدرسة بيت الرسول ﷺ",
    },
    tagline: { bn: "হাজারীবাগ, ঢাকা-১২০৫", en: "Hazaribagh, Dhaka-1205", ar: "حزاري باغ، دكا ١٢٠٥" },
    logoUrl: "/brand/logo.jpg",
    logoDarkUrl: "",
    faviconUrl: "/brand/icon.png",
    ogImage: "/brand/logo.jpg",
  },
  contact: {
    phone: "01324382780",
    phone2: "02-223370112",
    whatsapp: "8801324382780",
    email: "baiturrasulmadrasa@gmail.com",
    website: "https://baiturrasul.com",
    address: {
      bn: "৩৬/২ বাড্ডানগর লেন, হাজারীবাগ, ঢাকা-১২০৫",
      en: "36/2 Baddanagar Lane, Hazaribagh, Dhaka-1205",
      ar: "٣٦/٢ زقاق بادّانغار، حزاري باغ، دكا ١٢٠٥",
    },
    head: { bn: "মাওলানা জায়দুল কবীর", en: "Maulana Zaidul Kabir", ar: "مولانا زايدول كبير" },
    directions: {
      bn: "ঢাকার যে কোন স্থান থেকে আজিমপুর বা জিগাতলা হয়ে হাজারীবাগ পার্ক মাঠের উত্তরে (অংকিতা বেকারী বা চৌধুরীবাড়ি মোড়) ৩৬/২ বাড্ডানগর লেন, বাইতুর রাসূল ﷺ মাদরাসা অবস্থিত।\n\nঅথবা\n\nমুহাম্মদপুর বা বাবু বাজার ব্রিজ থেকে বেড়িবাঁধ দিয়ে কম্পানীঘাট নেমে হাজারীবাগ পার্ক মাঠের উত্তরে (অংকিতা বেকারী বা চৌধুরীবাড়ি মোড়) ৩৬/২ বাড্ডানগর লেন, বাইতুর রাসূল ﷺ মাদরাসা।",
      en: "From anywhere in Dhaka, travel via Azimpur or Zigatola to the north of Hazaribagh Park field (Ankita Bakery or Chowdhury Bari crossing). The madrasa is at 36/2 Baddanagar Lane.\n\nOr\n\nFrom Mohammadpur or Babu Bazar Bridge, follow the Beribadh road and get off at Companyghat, then head to the north of Hazaribagh Park field (Ankita Bakery or Chowdhury Bari crossing), 36/2 Baddanagar Lane.",
      ar: "من أي مكان في دكا، اتجه عبر عظيم بور أو جيغاتولا إلى شمال ساحة حديقة حزاري باغ (عند مخبز أنكيتا أو تقاطع تشودهوري باري)؛ وتقع المدرسة في ٣٦/٢ زقاق بادّانغار.\n\nأو\n\nمن محمد بور أو جسر بابو بازار، سِر على طريق السد (بيري باند) وانزل عند كومباني غات، ثم توجّه إلى شمال ساحة حديقة حزاري باغ (عند مخبز أنكيتا أو تقاطع تشودهوري باري)، ٣٦/٢ زقاق بادّانغار.",
    },
  },
  social: { facebook: "", youtube: "", twitter: "", instagram: "" },
  // Coordinates intentionally empty: they must be verified and entered by the institution.
  map: {
    provider: "osm",
    lat: null,
    lng: null,
    zoom: 17,
    label: { bn: "বাইতুর রাসূল ﷺ মাদরাসা", en: "Baitur Rasul ﷺ Madrasa", ar: "مدرسة بيت الرسول ﷺ" },
  },
  datetime: { ...DEFAULT_DATE_SETTINGS, calendar: "both" },
  theme: {
    defaultMode: "light",
    light: { primary: "#0b5d46", accent: "#b8893a" },
    dark: { primary: "#3fb68b", accent: "#d8b062" },
    headerStyle: "surface",
    footerStyle: "brand",
  },
  admission: { open: true },
};

type Key = keyof SiteSettings;

function merge<T extends Record<string, unknown>>(base: T, over: Record<string, unknown> | undefined): T {
  if (!over) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    if (v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object" && !Array.isArray(b)) {
      out[k] = merge(b as Record<string, unknown>, v as Record<string, unknown>);
    } else if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  await ensureBootstrap();
  const rows = await db.select().from(siteSettings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_SETTINGS) as Key[]) {
    out[k] = merge(DEFAULT_SETTINGS[k] as unknown as Record<string, unknown>, map.get(k));
  }
  return out as unknown as SiteSettings;
});

export async function saveSetting(key: Key, value: Record<string, unknown>) {
  await db
    .insert(siteSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedAt: new Date() } });
}
