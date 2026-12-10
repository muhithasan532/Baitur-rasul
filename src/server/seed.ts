/**
 * Starter content for Baitur Rasul.
 * Source: https://baiturrasul.com (about, contact, admission pages) and the official PDFs
 *   - /media/visit_forms/form.pdf  (guardian-with-student interview form)
 *   - /pdf/admission/12/           (admission information 1447/48 AH)
 * Nothing here is invented: items that the institution has not published (vision/mission, history
 * details, map coordinates, news, events) are intentionally left empty or as unpublished drafts.
 * English/Arabic versions of official admission information are seeded with status "review" so they
 * are NOT shown publicly until an administrator approves them.
 */
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  roles,
  siteSettings,
  pages,
  pageTranslations,
  pageSections,
  sectionTranslations,
  entries,
  entryTranslations,
  navItems,
  galleryCategories,
  galleryImages,
  documents,
} from "@/db/schema";
import { ROLE_DEFS } from "./permissions";
import { DEFAULT_SETTINGS } from "./settings";

type L3<T> = { bn?: T; en?: T; ar?: T };
type Status = "draft" | "review" | "published";

async function seedRoles() {
  for (const r of ROLE_DEFS) {
    await db
      .insert(roles)
      .values({ key: r.key, name: r.name, description: r.description, permissions: r.permissions })
      .onConflictDoUpdate({
        target: roles.key,
        set: { name: r.name, description: r.description, permissions: r.permissions },
      });
  }
}

async function seedSettings() {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db
      .insert(siteSettings)
      .values({ key, value: value as unknown as Record<string, unknown> })
      .onConflictDoNothing();
  }
}

type SeedSection = { type: string; config?: Record<string, unknown>; content: L3<Record<string, unknown>> };
type SeedPage = {
  slug: string;
  status: "draft" | "published";
  tr: L3<{ title: string; description?: string; status: Status }>;
  sections: SeedSection[];
};

async function insertPage(p: SeedPage) {
  const [page] = await db.insert(pages).values({ slug: p.slug, status: p.status }).returning();
  for (const l of ["bn", "en", "ar"] as const) {
    const t = p.tr[l];
    if (t)
      await db.insert(pageTranslations).values({
        pageId: page.id,
        locale: l,
        title: t.title,
        description: t.description ?? "",
        seoTitle: "",
        seoDescription: t.description ?? "",
        status: t.status,
      });
  }
  let order = 0;
  for (const s of p.sections) {
    const [sec] = await db
      .insert(pageSections)
      .values({ pageId: page.id, type: s.type, sortOrder: order++, enabled: true, config: s.config ?? {} })
      .returning();
    for (const l of ["bn", "en", "ar"] as const) {
      const c = s.content[l];
      if (c) await db.insert(sectionTranslations).values({ sectionId: sec.id, locale: l, content: c });
    }
  }
}

const PUB: Status = "published";

const HOME: SeedPage = {
  slug: "home",
  status: "published",
  tr: {
    bn: { title: "মূলপাতা", description: "বাইতুর রাসূল ﷺ মাদরাসা, হাজারীবাগ, ঢাকা — মাদানী নেসাব অনুসরণে পরিচালিত আবাসিক কিতাব বিভাগ।", status: PUB },
    en: { title: "Home", description: "Baitur Rasul ﷺ Madrasa, Hazaribagh, Dhaka — a residential Kitab-division madrasa following the Madani Nesab.", status: PUB },
    ar: { title: "الرئيسية", description: "مدرسة بيت الرسول ﷺ في حزاري باغ بدكا — مدرسة داخلية (قسم الكتب) تسير على النِّصاب المدني.", status: PUB },
  },
  sections: [
    {
      type: "hero",
      config: { image: "/demo/hero.jpg" },
      content: {
        bn: { eyebrow: "মাদানী নেসাব · আবাসিক কিতাব বিভাগ", heading: "বাইতুর রাসূল ﷺ মাদরাসা", subheading: "মজলিসে শুরা ও মজলিসে আমেলার মাধ্যমে পরিচালিত সম্পূর্ণ পুরুষ ও আবাসিক প্রতিষ্ঠান। হাজারীবাগ, ঢাকা।", primaryLabel: "ভর্তি সংক্রান্ত তথ্য", primaryHref: "/admission", secondaryLabel: "প্রতিষ্ঠান পরিচিতি", secondaryHref: "/about", imageAlt: "কিতাবের তাক (ডেমো ছবি)" },
        en: { eyebrow: "Madani Nesab · Residential Kitab Division", heading: "Baitur Rasul ﷺ Madrasa", subheading: "A residential, boys-only institution governed by a Majlis-e-Shura and Majlis-e-Amela, in Hazaribagh, Dhaka.", primaryLabel: "Admission information", primaryHref: "/admission", secondaryLabel: "About the madrasa", secondaryHref: "/about", imageAlt: "Shelf of Islamic books (demo image)" },
        ar: { eyebrow: "النِّصاب المدني · قسم الكتب الداخلي", heading: "مدرسة بيت الرسول ﷺ", subheading: "مؤسسة داخلية للبنين تُدار بمجلس الشورى والمجلس التنفيذي، في حزاري باغ بدكا.", primaryLabel: "معلومات القبول", primaryHref: "/admission", secondaryLabel: "عن المدرسة", secondaryHref: "/about", imageAlt: "رفّ كتب إسلامية (صورة تجريبية)" },
      },
    },
    {
      type: "intro",
      content: {
        bn: { heading: "প্রতিষ্ঠান পরিচিতি", body: "বাইতুর রাসূল ﷺ মাদরাসা ১৪২৯ হিজরি মোতাবেক ২০০৮ ঈসাব্দে প্রতিষ্ঠিত।\n\nশিক্ষা-নেসাব ও তালীম-তারবিয়তের ক্ষেত্রে মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর সর্বাত্মক অনুসরণে এটি পরিচালিত। এখানে শুধু কিতাব বিভাগ রয়েছে এবং শতভাগ আবাসিক ব্যবস্থা।", readMoreLabel: "বিস্তারিত পড়ুন", readMoreHref: "/about", imageAlt: "কুরআন পাঠরত শিক্ষার্থী (ডেমো ছবি)" },
        en: { heading: "About the institution", body: "Baitur Rasul ﷺ Madrasa was founded in 1429 AH (2008 CE).\n\nIt is run in comprehensive adherence to Madrasatul Madinah (Hazratpur, Keraniganj) in curriculum, instruction and character-building. It offers a Kitab division only, with a fully residential system.", readMoreLabel: "Read more", readMoreHref: "/about", imageAlt: "Student reading the Qur'an (demo image)" },
        ar: { heading: "نبذة عن المؤسسة", body: "تأسست مدرسة بيت الرسول ﷺ عام ١٤٢٩ هـ الموافق ٢٠٠٨ م.\n\nوتسير في المنهج والتعليم والتربية على نهج مدرسة المدينة (هزرتبور، كيرانيغنج) اتباعاً كاملاً. وفيها قسم الكتب فقط، بنظام داخلي كامل.", readMoreLabel: "اقرأ المزيد", readMoreHref: "/about", imageAlt: "طالب يقرأ القرآن (صورة تجريبية)" },
      },
    },
    {
      type: "stats",
      content: {
        bn: { heading: "এক নজরে", items: [{ value: "২০০৮", label: "প্রতিষ্ঠাকাল (ঈসাব্দ)", note: "১৪২৯ হিজরি" }, { value: "৭ বছর", label: "পূর্ণ মাদানী নেসাব", note: "ভর্তি তথ্যের ভিত্তিতে" }, { value: "১০০%", label: "আবাসিক", note: "অনাবাসিক ভর্তি নেই" }, { value: "১৫০ জন", label: "দাখেলার কোটা", note: "১ম বর্ষ" }] },
        en: { heading: "At a glance", items: [{ value: "2008", label: "Founded (CE)", note: "1429 AH" }, { value: "7 years", label: "Full Madani Nesab", note: "per admission information" }, { value: "100%", label: "Residential", note: "no day-scholar admission" }, { value: "150", label: "Admission quota", note: "1st year" }] },
        ar: { heading: "نظرة سريعة", items: [{ value: "٢٠٠٨", label: "سنة التأسيس (م)", note: "١٤٢٩ هـ" }, { value: "٧ سنوات", label: "النِّصاب المدني الكامل", note: "حسب معلومات القبول" }, { value: "١٠٠٪", label: "نظام داخلي", note: "لا قبول للطلاب الخارجيين" }, { value: "١٥٠", label: "حصة القبول", note: "السنة الأولى" }] },
      },
    },
    {
      type: "programs",
      config: { limit: 6 },
      content: {
        bn: { heading: "শিক্ষা কার্যক্রম", subheading: "মাদানী নেসাব অনুসরণে কিতাব বিভাগ।", viewAllLabel: "সব কার্যক্রম" },
        en: { heading: "Educational programs", subheading: "A Kitab division following the Madani Nesab.", viewAllLabel: "All programs" },
        ar: { heading: "البرامج التعليمية", subheading: "قسم الكتب على النِّصاب المدني.", viewAllLabel: "جميع البرامج" },
      },
    },
    {
      type: "features",
      content: {
        bn: { heading: "কেন বাইতুর রাসূল", subheading: "প্রতিষ্ঠানের প্রকাশিত তথ্যের ভিত্তিতে।", items: [{ title: "মাদানী নেসাব", text: "মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর সর্বাত্মক অনুসরণে শিক্ষা ও তারবিয়ত।" }, { title: "আবাসিক পরিবেশ", text: "শতভাগ আবাসিক ব্যবস্থা; তালীম ও তারবিয়ত একই পরিবেশে।" }, { title: "সংগঠিত পরিচালনা", text: "মজলিসে শুরা ও মজলিসে আমেলার মাধ্যমে প্রতিষ্ঠান পরিচালিত হয়।" }, { title: "নিয়মিত পরীক্ষা ও তারাক্কী", text: "দুই পর্বে চূড়ান্ত পরীক্ষা এবং অধ্যায়ভিত্তিক মৌখিক ও লিখিত মূল্যায়ন।" }] },
        en: { heading: "Why Baitur Rasul", subheading: "Based on the institution's published information.", items: [{ title: "Madani Nesab", text: "Education and character-building in comprehensive adherence to Madrasatul Madinah (Hazratpur, Keraniganj)." }, { title: "Residential environment", text: "A fully residential system with instruction and upbringing in one setting." }, { title: "Organised governance", text: "Governed through a Majlis-e-Shura and a Majlis-e-Amela." }, { title: "Regular exams & progression", text: "Final examinations in two terms plus chapter-wise oral and written assessment." }] },
        ar: { heading: "لماذا بيت الرسول", subheading: "استناداً إلى المعلومات المنشورة من المؤسسة.", items: [{ title: "النِّصاب المدني", text: "تعليم وتربية على نهج مدرسة المدينة (هزرتبور، كيرانيغنج) اتباعاً كاملاً." }, { title: "بيئة داخلية", text: "نظام داخلي كامل يجمع التعليم والتربية في بيئة واحدة." }, { title: "إدارة منظمة", text: "تُدار المؤسسة عبر مجلس الشورى والمجلس التنفيذي." }, { title: "اختبارات وترقٍّ منتظم", text: "اختبارات نهائية على فصلين مع تقويم شفهي وتحريري لكل باب." }] },
      },
    },
    {
      type: "news",
      config: { limit: 4, source: "both" },
      content: {
        bn: { heading: "নোটিশ ও সংবাদ", subheading: "প্রতিষ্ঠানের সর্বশেষ ঘোষণা।", viewAllLabel: "সব নোটিশ" },
        en: { heading: "Notices & news", subheading: "The latest announcements.", viewAllLabel: "All notices" },
        ar: { heading: "الإعلانات والأخبار", subheading: "آخر الإعلانات من المؤسسة.", viewAllLabel: "جميع الإعلانات" },
      },
    },
    {
      type: "events",
      config: { limit: 3 },
      content: {
        bn: { heading: "অনুষ্ঠান", subheading: "আসন্ন ও সাম্প্রতিক আয়োজন।", viewAllLabel: "সব অনুষ্ঠান" },
        en: { heading: "Events", subheading: "Upcoming and recent gatherings.", viewAllLabel: "All events" },
        ar: { heading: "الفعاليات", subheading: "فعاليات قادمة وحديثة.", viewAllLabel: "جميع الفعاليات" },
      },
    },
    {
      type: "cta",
      content: {
        bn: { heading: "১ম বর্ষে দাখেলা — ১৪৪৭/৪৮ হিজরি (২০২৬/২৭ ঈসাব্দ) শিক্ষাবর্ষ", body: "ভর্তি প্রক্রিয়া শুরু হয় ছাত্রসহ অভিভাবকের সাক্ষাতের মাধ্যমে। আবেদনের আগে ভর্তি সংক্রান্ত তথ্য মনোযোগ দিয়ে পড়ুন।", buttonLabel: "সাক্ষাতের আবেদন করুন", buttonHref: "/admission/apply", secondaryLabel: "ভর্তি সংক্রান্ত তথ্য", secondaryHref: "/admission" },
        en: { heading: "1st-year admission — 1447/48 AH (2026/27 CE) academic year", body: "Admission begins with an interview of the guardian together with the student. Please read the admission information carefully before applying.", buttonLabel: "Apply for interview", buttonHref: "/admission/apply", secondaryLabel: "Admission information", secondaryHref: "/admission" },
        ar: { heading: "القبول في السنة الأولى — العام الدراسي ١٤٤٧/٤٨ هـ (٢٠٢٦/٢٧ م)", body: "تبدأ إجراءات القبول بمقابلة ولي الأمر مع الطالب. يرجى قراءة معلومات القبول بعناية قبل التقديم.", buttonLabel: "التقديم على المقابلة", buttonHref: "/admission/apply", secondaryLabel: "معلومات القبول", secondaryHref: "/admission" },
      },
    },
    {
      type: "location",
      content: {
        bn: { heading: "অবস্থান", body: "৩৬/২ বাড্ডানগর লেন, হাজারীবাগ, ঢাকা-১২০৫। হাজারীবাগ পার্ক মাঠের উত্তরে (অংকিতা বেকারী বা চৌধুরীবাড়ি মোড়)।" },
        en: { heading: "Location", body: "36/2 Baddanagar Lane, Hazaribagh, Dhaka-1205. North of Hazaribagh Park field (Ankita Bakery / Chowdhury Bari crossing)." },
        ar: { heading: "الموقع", body: "٣٦/٢ زقاق بادّانغار، حزاري باغ، دكا ١٢٠٥. شمال ساحة حديقة حزاري باغ (عند مخبز أنكيتا أو تقاطع تشودهوري باري)." },
      },
    },
  ],
};

const ABOUT_BN = `## পরিচিতি
- **নাম:** বাইতুর রাসূল ﷺ মাদরাসা।
- **প্রতিষ্ঠাকাল:** ১৪২৯ হিজরি মোতাবেক ২০০৮ ঈসাব্দ।
- **প্রতিষ্ঠানের পরিচালনা পদ্ধতি:** মজলিসে শুরা ও মজলিসে আমেলার মাধ্যমে পরিচালিত।
- **প্রতিষ্ঠানের প্রকার:** সম্পূর্ণ পুরুষ ও আবাসিক।
- **শিক্ষাকারিকুলাম:** মাদানী নেসাব। মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর সর্বাত্মক অনুসরণে পরিচালিত।
- **বিভাগসমূহ:** শুধু কিতাব বিভাগ। মাদানী নেসাব।
- **আর্থিক ব্যবস্থা:** ছাত্রদের মাসিক অযিফা ও ভর্তি অযিফার মাধ্যমে পরিচালিত।
- **প্রতিষ্ঠানের অবস্থান:** ৩৬/২ বাড্ডানগর লেন, হাজারীবাগ, ঢাকা-১২০৫।`;
const ABOUT_EN = `## About
- **Name:** Baitur Rasul ﷺ Madrasa.
- **Founded:** 1429 AH (2008 CE).
- **Governance:** Run through a Majlis-e-Shura and a Majlis-e-Amela.
- **Type:** Boys only, fully residential.
- **Curriculum:** Madani Nesab, run in comprehensive adherence to Madrasatul Madinah (Hazratpur, Keraniganj).
- **Divisions:** Kitab division only (Madani Nesab).
- **Finance:** Sustained through students' monthly and admission contributions (ayifa).
- **Location:** 36/2 Baddanagar Lane, Hazaribagh, Dhaka-1205.`;
const ABOUT_AR = `## نبذة
- **الاسم:** مدرسة بيت الرسول ﷺ.
- **سنة التأسيس:** ١٤٢٩ هـ الموافق ٢٠٠٨ م.
- **الإدارة:** تُدار عبر مجلس الشورى والمجلس التنفيذي.
- **النوع:** للبنين فقط، بنظام داخلي كامل.
- **المنهج:** النِّصاب المدني، على نهج مدرسة المدينة (هزرتبور، كيرانيغنج) اتباعاً كاملاً.
- **الأقسام:** قسم الكتب فقط (النِّصاب المدني).
- **التمويل:** عبر المساهمات الشهرية ومساهمة القبول من الطلاب (الأظيفة).
- **الموقع:** ٣٦/٢ زقاق بادّانغار، حزاري باغ، دكا ١٢٠٥.`;

const ACADEMICS_BN = `## নেসাব
শিক্ষার নেসাবের ক্ষেত্রে এবং তালীম, তারবিয়তসহ সকল ক্ষেত্রে সাধ্যের মধ্যে মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর অনুসরণে যথাসাধ্য চেষ্টা করা হয়।

## শিক্ষাবর্ষ ও অর্থবর্ষ
- শিক্ষাবর্ষ: শাওয়াল থেকে শা'বান পর্যন্ত।
- অর্থবর্ষ: শাওয়াল থেকে রমযান পর্যন্ত।

পূর্ণ শিক্ষাবর্ষ দুই ভাগে বিভক্ত:
- প্রথম ভাগ: শাওয়াল থেকে রবিউল আউয়াল পর্যন্ত।
- দ্বিতীয় ভাগ: রবিউস সানী থেকে শা'বান পর্যন্ত।

## পরীক্ষা
- ১ম পর্বের চূড়ান্ত পরীক্ষা: ৫–১৪ই রবিউল আউয়াল।
- ২য় পর্বের চূড়ান্ত পরীক্ষা: ১১–২৩ শা'বান।
- অন্যান্য পরীক্ষা: মূল ও গুরুত্বপূর্ণ বিষয়গুলোর অধ্যায়ভিত্তিক মৌখিক ও লিখিত পরীক্ষা অধ্যায়গুলো শেষ হওয়ার পর পর।

## তারাক্কী / পরবর্তী শ্রেণিতে দাখেলার সুযোগ
- পরীক্ষাগুলোতে শ্রেণিভিত্তিক নির্ধারিত নম্বর পাওয়া।
- কোটার হিসেবে মেধা তালিকার অন্তর্ভুক্ত থাকা।
- ইবাদত-মোয়াশারা, আদব-আখলাক, পরিশ্রম-আগ্রহ ও উপস্থিতি ইত্যাদির ক্ষেত্রে নেগরান উস্তাদের ইতিবাচক মন্তব্য থাকা।
- ২য় বর্ষ থেকে ৭ম বর্ষ পর্যন্ত ভর্তি বার্ষিক পরীক্ষার পরপর। আর নতুন ১ম বর্ষ ২৬ শে শা'বান থেকে ১০ ই শাওয়ালের মধ্যে হতে হবে।

## বিরতি (ছুটি)
- মাদরাসার ছুটিবিধি কঠোরভাবে পালন করতে হবে। খোলার তারিখে ও ছুটির শনিবার দরসের পূর্বে তালিবুল ইলমকে মাদরাসায় উপস্থিত করা অভিভাবকের দায়িত্ব। এবিষয়ে কোন প্রকার ওযর গ্রহণযোগ্য হবে না।
- মাদরাসার ছুটিসমূহ: প্রতি ১৫ দিন অন্তর শুক্রবার ফজরের পর থেকে শনিবার সকাল ৮টার পূর্ব পর্যন্ত। ৬ই যিলহজ্জ থেকে ১৯ই যিলহজ্জ পর্যন্ত মোট ১৪ দিন। ১৫ রবিউল আউয়াল থেকে ২৯ শে রবিউল আউয়াল পর্যন্ত মোট ১৫ দিন এবং ২৫ শে শা'বান থেকে ৮ই শাওয়াল পর্যন্ত মাদরাসার লেখা পড়ার নিয়মিত কার্যক্রম বন্ধ থাকবে।
- উক্ত ছুটিসমূহ ব্যতীত অন্যান্য সকল ছুটি নেয়ার ক্ষেত্রে অভিভাবক নিজে দরখাস্ত করবেন এবং অতিরিক্ত ছুটি নেয়ার ক্ষেত্রে অভিভাবকের দায়িত্ববোধ ও মানসিকতার প্রতি প্রতিষ্ঠানের বিশেষ দৃষ্টি থাকবে।
- পারিবারিক উৎসবে তালিবুল ইলমের অংশগ্রহণ কাম্য হলে, তার তারিখ তালিবুল ইলমের সময়সূচী লক্ষ্য রেখে করতে হবে।`;

const ADMISSION_BN = `## ১ম বর্ষে দাখেলা প্রক্রিয়া — ১৪৪৭/৪৮ হিজরি (২০২৬/২৭ ঈসাব্দ) শিক্ষাবর্ষ
### দাখেলার জন্য ধারাবাহিক কাজসমূহ
- অভিভাবককে সরাসরি মাদরাসার দফতর থেকে বা baiturrasul.com থেকে “দাখেলা সংক্রান্ত তথ্যাবলী” সংগ্রহ করতঃ ভালোভাবে পড়তে হবে।
- তথ্যাবলী পড়ার পর যদি অভিভাবক মনে করেন যে তালিবুল ইলমের জন্য এই প্রতিষ্ঠানে দাখেল হওয়া সম্ভব, তবে নিজের পূর্ণ পরিচয় ও তালিবুল ইলমের পরিচয় উল্লেখ করে “অভিভাবক-সাক্ষাৎ” পত্রটি পূর্ণ করবেন এবং তা সরাসরি দফতরে জমা দেবেন, হোয়াটসঅ্যাপে (০১৩২৪৩৮২৭৮০) বা baiturrasulmadrasa@gmail.com এ পাঠাবেন — অথবা এই ওয়েবসাইটের অনলাইন ফরম ব্যবহার করবেন।
- পত্র জমা দিয়ে অপেক্ষা করবেন; মাদরাসা থেকে যোগাযোগ করা হবে এবং সাক্ষাতের জন্য সময় দেয়া হবে।
- সাক্ষাৎপর্ব ইতিবাচক হলে দফতর থেকে দাখেলাপত্রটি সংগ্রহ করে আনুষ্ঠানিক দাখেলার কার্যক্রম শুরু করতে হবে।
- আনুষ্ঠানিক কার্যক্রম শেষ হলে দফতর থেকে ছাত্রের মাদরাসায় আসার তারিখ, প্রয়োজনীয় সামান, প্রতিষ্ঠানের সাথে যোগাযোগের নম্বরসম্বলিত কাগজ সংগ্রহ করতে হবে।

### সাক্ষাৎ ও দাখেলার তারিখ ও সময়
- ২৬ শে শা'বান থেকে ৩০ শে শা'বান পর্যন্ত: প্রত্যহ সকাল ১০টা থেকে রাত ১০টা পর্যন্ত।
- ১লা রমযান থেকে ২৫ শে রমযান পর্যন্ত: প্রত্যহ সকাল ১০:৩০টা থেকে বিকাল ৫টা পর্যন্ত।
- ৬ ই শাওয়াল থেকে ৮ ই শাওয়াল পর্যন্ত: প্রত্যহ সকাল ১০টা থেকে রাত ১০টা পর্যন্ত।

**বিঃ দ্রঃ** (ক) দাখেলার সময় ও তারিখ কোটা (১৫০ জন) পূরণ সাপেক্ষে। (খ) ১লা শা'বান থেকে সাক্ষাৎপর্ব শেষ করে ভর্তির সম্মতিপত্র গ্রহণ করা যাবে।

### যোগাযোগ: দাখেলার জন্য
- (ক) ০১৩২৪৩৮২৭৮০
- (খ) ০২-২২৩৩৭০১১২
- ঠিকানা: বাইতুর রাসূল ﷺ মাদরাসা, ৩৬/২ বাড্ডানগর লেন, হাজারীবাগ, ঢাকা-১২০৫।

## অর্থসংক্রান্ত তথ্য
- শাওয়াল থেকে শা'বান পর্যন্ত তালিবুল ইলমের মাদরাসায় অবস্থান করার বিপরীতে অভিভাবককে প্রতি মাসে ৫,৭০০/= টাকা করে অযীফা প্রদান করতে হবে। (ছুটি ও অনুপস্থিতির দিনগুলিতেও অর্থাৎ সর্বাবস্থায় শাওয়াল হতে শা'বান পর্যন্ত ১১ মাসে মোট ৬২,৭০০/= প্রদান করতে হবে।)
- বছরের মাঝে তালিবুল ইলমকে নিয়ে যেতে চাইলে বছরের বাকী মাসগুলোর ন্যূনতম অযীফা (৩,০০০/=) টাকা করে দিয়ে যাওয়া অভিভাবকের দায়িত্ব।
- রমযান মাসের নির্ধারিত ওযীফা আবাসিক-অনাবাসিক সকল তালিবুল ইলমের জন্য ৩,০০০/= টাকা। যা বার্ষিক পরীক্ষার আগে শাবান মাসের ওযীফার সাথে প্রদান করতে হবে।
- দাখেলার সময় দাখেলাপত্র, দাখেলা সম্মানি ও বাক্স, বিছানা ফিসহ অন্যান্য বিষয় বাবদ ১০,২০০/= টাকা এবং শাওয়াল মাসের মাসিক অযীফা ৫,৭০০/= টাকা প্রদান করতে হবে। অর্থাৎ দাখেলার সময় ১ম মাসে ১৫,৯০০/= টাকা প্রদান করতে হবে।
- পরবর্তী মাস থেকে অর্থাৎ জিলকৃদ থেকে শা'বান পর্যন্ত প্রতি মাসে শুধু ৫,৭০০/= টাকা করে প্রদান করতে হবে।
- তালিবুল ইলমের ওযীফার অর্থ প্রতি আরবী মাসে ১০ তারিখের মধ্যে অবশ্যই পৌঁছাতে হবে। ১৫ তারিখের পরও তা পৌঁছাতে ব্যর্থ হলে, মাদরাসায় তালিবুল ইলমের অবস্থান স্থগিত হতে পারে।
- ২য় থেকে ৭ম বর্ষ পর্যন্ত সকল তালিবুল ইলমকে শা'বান মাসে বার্ষিক পরীক্ষার পরপর ভর্তি হতে হবে এবং শা'বান মাসের ১০ তারিখের আগে বর্তমান শা'বানের অযীফাসহ রমযানের নির্ধারিত অযীফা প্রদান করে বার্ষিক পরীক্ষায় অংশগ্রহণ করবে।
- **আল্লাহ না করুন, অস্বাভাবিক মুদ্রাস্ফীতি হলে মাসিক অযীফা আরো বৃদ্ধির প্রয়োজন হতে পারে। সেই বিষয়টি বিবেচনায় রাখতে হবে।**

### এক নজরে আর্থিক বিষয় (নতুন ১ম বর্ষ)
| দাখেলা পত্র | দাখেলা সম্মানী (বাক্স, বিছানা, ইজতেমায়ী সামান, মাসিক পরীক্ষা, পাঠাগার, হাফলা ইত্যাদি — এককালীন) | মাসিক অযীফা (শাওয়াল–৪৭ হি.) | দাখেলার সময় ১ম মাসে সর্বমোট | পরবর্তী মাস থেকে মাসিক অযীফা | শা'বানের সাথে রমযানের মাসিক অযীফা |
| ২০০/= | ১০,০০০/= | ৫,৭০০/= | ১৫,৯০০/= | ৫,৭০০/= | ৩,০০০/= |`;

const ADMISSION_EN = `## 1st-year admission process — 1447/48 AH (2026/27 CE) academic year
### Sequence of steps
- The guardian collects the "Admission Information" from the madrasa office or from baiturrasul.com and reads it carefully.
- If the guardian feels that admission here is suitable for the student, they complete the "Guardian Interview" form stating their own and the student's details, and submit it at the office, by WhatsApp (01324382780) or to baiturrasulmadrasa@gmail.com — or use the online form on this website.
- Wait after submitting; the madrasa will contact you and give a time for the interview.
- If the interview is positive, collect the admission form from the office and begin the formal admission process.
- When the formal process is complete, collect the paper stating the student's arrival date, required items and the institution's contact numbers.

### Interview and admission dates and times
- 26–30 Sha'ban: daily 10:00 am – 10:00 pm.
- 1–25 Ramadan: daily 10:30 am – 5:00 pm.
- 6–8 Shawwal: daily 10:00 am – 10:00 pm.

**Note:** (a) Admission dates and times are subject to the quota (150 students) not being filled. (b) After the interviews end from 1 Sha'ban, the admission consent letter can be collected.

### Contact for admission
- (a) 01324382780
- (b) 02-223370112
- Address: Baitur Rasul ﷺ Madrasa, 36/2 Baddanagar Lane, Hazaribagh, Dhaka-1205.

## Financial information (new 1st year)
| Admission form | Admission fee (box, bedding, communal items, monthly exam, library, etc. — one-time) | Monthly ayifa (Shawwal–1447 AH) | Total in the 1st month at admission | Monthly ayifa from next month | Ramadan ayifa, paid with Sha'ban |
| 200/= | 10,000/= | 5,700/= | 15,900/= | 5,700/= | 3,000/= |

Please read the full Bengali admission information (the official text) for all details, including payment deadlines.`;

const ADMISSION_AR = `## إجراءات القبول في السنة الأولى — العام الدراسي ١٤٤٧/٤٨ هـ (٢٠٢٦/٢٧ م)
### خطوات التقديم
- يحصل ولي الأمر على «معلومات القبول» من مكتب المدرسة أو من موقع baiturrasul.com ويقرؤها بعناية.
- إن رأى ولي الأمر أن القبول هنا مناسب للطالب، فيملأ نموذج «مقابلة ولي الأمر» بذكر بياناته وبيانات الطالب، ويسلّمه في المكتب أو عبر واتساب (01324382780) أو إلى baiturrasulmadrasa@gmail.com — أو يستخدم الاستمارة الإلكترونية في هذا الموقع.
- ينتظر بعد التقديم؛ وستتواصل معه المدرسة وتحدد موعد المقابلة.
- إذا كانت المقابلة إيجابية يستلم نموذج القبول من المكتب ويبدأ إجراءات القبول الرسمية.
- بعد انتهاء الإجراءات يستلم ورقة تتضمن موعد قدوم الطالب والمستلزمات وأرقام التواصل مع المؤسسة.

### مواعيد المقابلة والقبول
- من ٢٦ إلى ٣٠ شعبان: يومياً من العاشرة صباحاً حتى العاشرة مساءً.
- من ١ إلى ٢٥ رمضان: يومياً من ١٠:٣٠ صباحاً حتى الخامسة مساءً.
- من ٦ إلى ٨ شوال: يومياً من العاشرة صباحاً حتى العاشرة مساءً.

**ملاحظة:** (أ) مواعيد القبول مرهونة باكتمال الحصة (١٥٠ طالباً). (ب) بعد انتهاء المقابلات اعتباراً من ١ شعبان يمكن استلام خطاب الموافقة على القبول.

### التواصل بشأن القبول
- (أ) 01324382780
- (ب) 02-223370112
- العنوان: مدرسة بيت الرسول ﷺ، ٣٦/٢ زقاق بادّانغار، حزاري باغ، دكا ١٢٠٥.

## المعلومات المالية (السنة الأولى الجديدة)
| نموذج القبول | رسوم القبول (صندوق، فراش، مستلزمات مشتركة، اختبار شهري، مكتبة… — مرة واحدة) | الأظيفة الشهرية (شوال–١٤٤٧ هـ) | المجموع في الشهر الأول عند القبول | الأظيفة الشهرية من الشهر التالي | أظيفة رمضان مع شعبان |
| 200/= | 10,000/= | 5,700/= | 15,900/= | 5,700/= | 3,000/= |

يرجى الرجوع إلى معلومات القبول الكاملة بالبنغالية (النص الرسمي) لمعرفة جميع التفاصيل ومنها مواعيد السداد.`;

const RULES_BN = `## দাখেলা সংক্রান্ত তথ্যাবলী
- দাখেলার সময় তালিবুল ইলমদের অভিভাবকের উপস্থিতি জরুরী এবং ফরমে লিখিত সমস্ত তথ্য অভিভাবককে প্রদান করতে হবে।
- বাবা, মা, উপার্জনক্ষম বড় ভাই বা বোনই শুধু অভিভাবক হিসেবে পরিচিতি পাবেন।
- তালিবুল ইলমের নিজের এবং অভিভাবকের ছবি, জন্মনিবন্ধন পত্রের বা জাতীয় পরিচয় পত্রের ফটোকপি প্রদান করতে হবে।
- **শুধুমাত্র ১ম বর্ষে দাখেলার সুযোগ রয়েছে এবং শতভাগ আবাসিক; অনাবাসিক দাখেল হওয়ার কোন সুযোগ নেই।**
- হাফেজ ছাত্রের ক্ষেত্রে অনূর্ধ্ব ১৬ বৎসর। গাইরে হাফেজের ক্ষেত্রে অনূর্ধ্ব ১৪ বৎসর।
- ১ম বর্ষে দাখেলার জন্য: (ক) হাফেজ হলে হিফজুল কুরআন এবং বাংলা লিখিত ও মৌখিক পরীক্ষা দিতে হবে। (খ) হাফেজ না হলে নাযেরায়ে কুরআন এবং বাংলা লিখিত ও মৌখিক পরীক্ষা দিতে হবে।

## যারা দাখেলার জন্য আবেদন করবেন না
- যারা রাজনীতি বা সরকার কর্তৃক নিষিদ্ধ কোন সংগঠনের সাথে অতীতে বা বর্তমানে জড়িত ছিল বা আছে।
- যারা ফৌজদারী কোন মামলার তালিকাভুক্ত।
- যারা মাদরাসা শিক্ষার পাশাপাশি অন্য কোন শিক্ষা কারিকুলামেও অংশগ্রহণ করতে চায়।
- **যাদের এই মাদরাসায় পূর্ণ মাদানী নেসাব (৭ বছর) পড়ার ইচ্ছা নাই।**
- **যারা কোন বোর্ডের সনদ লাভের প্রয়োজন অনুভব করবে।**
- যারা শুধুমাত্র আরবী ভাষা শেখার উদ্দেশ্যে ২-৩ বছরের জন্য দাখিল হতে চায়।
- যারা অমনোযোগী, নিজ থেকে পড়ে না, চাপ দিয়ে পড়া-লেখা করাতে হয়।
- যারা খুব চঞ্চল, দৌড়ঝাঁপ খেলাধুলা প্রিয়।
- **যাদের শিক্ষাবিষয়ক পরামর্শক অত্র মাদরাসার শিক্ষক ব্যতীত অন্য কেউ হবেন।**
- যাদের মাদরাসার খরচ বহন করবেন নিজ পরিবার ছাড়া অন্য কেউ।
- যারা বাইরে বিভিন্ন প্রতিযোগিতায় অংশগ্রহণে আগ্রহী।
- যারা কোন মাদরাসা থেকে বহিষ্কৃত।
- যাদের গ্রহণযোগ্য ওজর ছাড়া পড়াশুনায় বিরতি পড়েছে এবং বয়সও বেশি হয়ে গিয়েছে।
- যারা মোবাইল ফোন ব্যবহার করে।
- যারা ইন্টারনেট/ ফেইসবুক ব্যবহার করে।
- যারা অত্র মাদরাসার তা'লীমের বাইরে অতিরিক্ত অধ্যয়নাগ্রহী।
- যারা পড়াশুনার পাশাপাশি ছোটখাট ব্যবসায় জড়াতে চায়।
- যারা বাবা-মার অমতে অত্র মাদরাসায় দাখেল হতে চায়।
- যাদের অসুস্থতার কারণে বা সাধারণ ভাবে মাতবাখের খাবার গ্রহণ করতে সমস্যা হয় এবং বাহিরের খাবার গ্রহণ করতে হয়।
- মাদরাসার এই কঠিন পরিবেশ যাদের স্বাস্থ্য বা তবীয়তের সাথে মিলবে না।

**বিঃ দ্রঃ** উল্লেখিত বিষয়গুলো গোপন রাখা আমানতের খেয়ানত। পরবর্তীতে জানা গেলে মাদরাসায় অবস্থানের সুযোগ বাতিল হবে।

## সাক্ষাৎ ও ফোনে যোগাযোগ
- তালিবুল ইলমের সাথে দেখা করতে হলে বা ফোনে কথা বলতে হলে দরস, মুযাকারা, নামায ও বিশ্রামের সময়টুকু ছাড়া অন্য সময় করতে হবে। অর্থাৎ ফজরের পর থেকে ৭:৩০ পর্যন্ত এবং আছরের পর থেকে মাগরিব পর্যন্ত। তবে রাত ৯:৩০ থেকে ১০:০০ পর্যন্ত শুধু ফোনে কথা বলার সুযোগ থাকবে।
- অভিভাবক বা নিজ পরিবারের সদস্য ছাড়া কেউ সরাসরি তালিবুল ইলমের সাথে কথা বা সাক্ষাৎ করতে পারবেন না।
- নেগরান উস্তাদের ফোন দিয়ে তালিবুল ইলমের শুধু খোঁজ নেয়া যাবে। তাঁর ফোন দিয়ে তালিবুল ইলমের সাথে কথা বলা যাবে না। প্রয়োজনে তালিবুল ইলম মাদরাসার ফোনে অভিভাবকের সাথে কথা বলবে।
- অভিভাবক তালিবুল ইলমের সাথে সরাসরি কথা বলতে চাইলে নেগরান উস্তাদকে জানাবেন। নেগরান উস্তাদ তালিবুল ইলমকে তার অভিভাবকের সাথে মাদরাসার টেলিফোন দিয়ে কথা বলার ব্যবস্থা করবেন।
- স্বাভাবিক অবস্থায় তালিবুল ইলমের সাথে সর্বোচ্চ ৩ মিনিট ফোনে কথা বলা যাবে এবং ১ম ও ২য় বর্ষের তালিবুল ইলমরা সপ্তাহে ২দিন আর ৩য় থেকে ৭ম বর্ষের তালিবুল ইলমরা সপ্তাহে ১ দিন কথা বলবে।
- ফরমে উল্লেখিত অভিভাবকের ফোন নম্বর ছাড়া অন্য কোন নম্বরে তালিবুল ইলমের সাথে কথা বলা যাবে না এবং অপরিচিত নম্বর ধরা হয় না।
- দপ্তরের সাথে যোগাযোগ করে তালিবুল ইলমের সাথে সাক্ষাৎ করতে হবে। সরাসরি তালিবুল ইলমের কামরায় গমন করা এবং দেখা করা নিয়মবিরুদ্ধ হবে।

## পোশাক
- পায়জামা-পাঞ্জাবি, লুঙ্গি পোশাক হিসেবে ব্যবহার করতে হবে। পায়জামা-পাঞ্জাবি সাদা হতে হবে।
- দায়েমী (সার্বক্ষণিক) পোশাক হবে পাঞ্জাবি ও পায়জামা। লুঙ্গি শুধু গোসল ও কাপড় পরিবর্তনের সময় ব্যবহার করবে। আর ঘুমের সময় পায়জামা পরতে হবে এবং গেঞ্জি বা ফতুয়া পরতে পারবে।
- পাঞ্জাবির কাপড় হবে টরে বা পপলিন জাতীয়, যাতে ইস্ত্রি বা মাড়ের প্রয়োজন না পড়ে।
- টুপি সাদা হবে। পাঁচকল্লি হওয়া উত্তম ও কাঙ্ক্ষিত। অন্যথায় তালিবুল ইলমের শান অনুযায়ী টুপি হবে।
- ব্যাগ, স্যান্ডেল ইত্যাদি ব্যবহারের ক্ষেত্রে তালিবুল ইলমের শানের প্রতি লক্ষ্য রাখতে হবে।
- রেডিমেড পাঞ্জাবি বা এমন কাপড়ের তৈরী পাঞ্জাবি যা রেডিমেড পাঞ্জাবি বা সার্টের সাথে সাদৃশ্য রাখে, তা পরা যাবে না।
- হাতাওয়ালা সাদা গেঞ্জি পরতে হবে। স্যান্ডো গেঞ্জি সম্পূর্ণভাবে নিষিদ্ধ।
- কোন লেখা, কোন কিছুর ছবি বা কোন কিছুর বিজ্ঞাপনযুক্ত গেঞ্জি পরা যাবে না।
- চুল ও মোচ ছোট ছোট করে রাখবে। সপ্তাহে একদিন (মাদরাসার নির্ধারিত দিন) নখ কাটবে।
- প্রত্যহ ঘুম থেকে উঠে এবং ঘুমাতে যাওয়ার পূর্বে দুই বেলা ব্রাশ করবে।
- দাড়ি কাটা বা ছেড়ার মত গর্হিত কাজ থেকে বিরত থাকবে।
- হাতঘড়ি ও অপ্রয়োজনে আংটি পরা থেকে বিরত থাকবে। চেইন, সানগ্লাস ইত্যাদি পরা যাবে না।
- শীতকালের পোশাক তালিবুল ইলমের শান মোতাবেক হতে হবে।

## অবস্থান ও খাবার
- সব সময় মাদরাসার ভবনের ভিতর অবস্থান করবে। আছরের পরও বাহিরে যাওয়া যাবে না।
- মাদরাসার মাতবাখ থেকে প্রদত্ত খাবারই গ্রহণ করতে হবে এবং বাহির থেকে খাবার আনার অনুমতি পাবে না। মাতবাখ থেকে তিন বেলা সাধারণ খাবার প্রদান করা হয়।
- নিজ বাড়ি থেকে খাবার না আনাই কাম্য। তবে বিশেষ অনুমতি সাপেক্ষে আনা হলে আলাদা দস্তরখানে বসবে। বাসা থেকে এমন খাবার আনবে না যা দস্তরখানে বসে খেতে হয়।
- হোটেল থেকে নাস্তা বা খাবার কিনে এনে খাওয়া যাবে না। শুকনো খাবার যা সুন্দুকে রাখা সম্ভব তা সাথে রাখতে পারবে।

## বিদায় প্রদান
নিম্নের বিষয়গুলো পাওয়া গেলে ছাত্রকে প্রতিষ্ঠান থেকে বিদায় প্রদান করা হবে:
- মাদরাসার সাধারণ নিয়মগুলো বারবার অমান্য করলে; উস্তাদদের সাথে চূড়ান্ত পর্যায়ে বেয়াদবী করলে; মাদরাসার কারো সাথে মারামারি করলে।
- বিশৃংখলাকারী সাব্যস্ত হলে; চূড়ান্ত পর্যায়ের অমনোযোগী হলে।
- মোবাইল ফোন বা ফেইসবুক ব্যবহার করলে; মোবাইল ফোন, ল্যাপটপ, বই ইত্যাদি যা মাদরাসায় নিষিদ্ধ তা পাওয়া গেলে (এসব বস্তু বাজেয়াপ্ত করা হবে এবং ফেরত দেয়া হবে না)।
- যার মাধ্যমে কোন দুর্ঘটনার আশংকা করা হবে; যে অন্য ছাত্রকে নিষিদ্ধ কাজ বা নিষিদ্ধ বস্তু ব্যবহারে সহায়তা করবে।
- দাখেলার সময় এমন কোন তথ্য গোপন করা যা প্রকাশ করলে দাখেলার সুযোগ হত না।
- অন্য কোন কারিকুলামে দাখেল হলে বা পরীক্ষায় অংশগ্রহণ করলে; মাদরাসা থেকে পলায়ন করা।
- অভিভাবক বা মাদরাসা কর্তৃপক্ষের অগোচরে অন্য কোথাও রাত কাটানো।
- মাদরাসার ফিকির ও চেতনা বিরোধী অন্য কোন ফিকির বা চেতনা ধারণ করলে।

## বিদায় গ্রহণ
- দরখাস্তের মাধ্যমে মাদরাসা থেকে বিদায় গ্রহণ করতে হবে। দরখাস্ত প্রদানের দিন থেকে তালিবুল ইলমের দাখেলা বাতিল হবে এবং সেই দিন থেকে তার যাবতীয় আর্থিক হিসাব বন্ধ হবে। দরখাস্তের আগে অনুপস্থিতির দিনগুলোর মাসিক অজিফা অভিভাবককে প্রদান করতে হবে।
- বিদায় গ্রহণের দরখাস্ত প্রদানকালে অভিভাবক বা তার প্রতিনিধির উপস্থিতি প্রয়োজন। দফতর থেকে লিখিত দরখাস্ত সংগ্রহ করবে এবং তা পূরণ করে দফতরে জমা দিবে। যাবতীয় আনুষ্ঠানিকতা শেষ করে ছাড়পত্র গ্রহণ করবে।
- বিদায়ের পূর্বে মাদরাসার পরিচয়পত্রটি ফেরত দিয়ে যাবে।
- বিদায় গ্রহণ করার পর বা অনুপস্থিতির ১ মাসের মধ্যে সামান নিয়ে যেতে হবে। না নিয়ে গেলে তা মাদরাসা কর্তৃপক্ষ দান বা বিক্রি করে দেয়ার অধিকার রাখবেন।`;

const INTERVIEW_BN = `## ছাত্রসহ অভিভাবকের সাক্ষাৎ
ভর্তি প্রক্রিয়ার প্রথম ধাপ হলো অভিভাবকের সাক্ষাৎ। অভিভাবক নিজের পূর্ণ পরিচয় ও তালিবুল ইলমের পরিচয় উল্লেখ করে “অভিভাবক-সাক্ষাৎ” ফরমটি পূরণ করবেন।

- ফরমটি এই ওয়েবসাইটে অনলাইনে পূরণ করা যাবে, অথবা মূল পিডিএফ ফরম ডাউনলোড করে প্রিন্ট দিয়ে দফতরে জমা দেওয়া যাবে।
- ফরমে অভিভাবকের তথ্য, ছাত্রের তথ্য, মক্তব/হিফজ/অন্যান্য শিক্ষাগত তথ্য এবং মাদরাসার নেসাব সম্পর্কে ধারণা জানতে চাওয়া হয়।
- জমা দেওয়ার পর মাদরাসা থেকে যোগাযোগ করে সাক্ষাতের সময় দেওয়া হবে।

সাক্ষাতের তারিখ ও সময়ের জন্য “ভর্তি সংক্রান্ত তথ্য” পাতা দেখুন।`;

const PRIVACY = {
  bn: `## আপনার তথ্যের নিরাপত্তা
ভর্তি আবেদন ফরমে আপনি যে তথ্য দেন (অভিভাবক ও ছাত্রের নাম, ঠিকানা, ফোন নম্বর, শিক্ষাগত তথ্য) তা শুধু ভর্তি প্রক্রিয়ার জন্য সংরক্ষণ ও ব্যবহার করা হয়।
- এই তথ্য ওয়েবসাইটে প্রকাশ করা হয় না।
- শুধু অনুমোদিত মাদরাসা কর্মকর্তারা তা দেখতে পারেন।
- আপনি চাইলে মাদরাসার দফতরে যোগাযোগ করে তথ্য সংশোধন বা মুছে ফেলার অনুরোধ করতে পারেন।
- ওয়েবসাইট শুধু পছন্দের ভাষা ও থিম মনে রাখার জন্য ব্রাউজারে ছোট প্রাধান্য-সেটিং সংরক্ষণ করে।`,
  en: `## How we protect your information
The details you provide in the admission application (guardian and student names, address, phone number, educational background) are stored and used only for the admission process.
- This information is never published on the website.
- Only authorised madrasa staff can view it.
- You may contact the madrasa office to ask for corrections or deletion.
- The website stores small preference settings in your browser only to remember your language and theme.`,
  ar: `## كيف نحمي بياناتك
البيانات التي تقدّمها في طلب القبول (أسماء ولي الأمر والطالب، العنوان، رقم الهاتف، الخلفية التعليمية) تُحفظ وتُستخدم لإجراءات القبول فقط.
- لا تُنشر هذه البيانات في الموقع إطلاقاً.
- لا يطّلع عليها إلا موظفو المدرسة المخوَّلون.
- يمكنك التواصل مع مكتب المدرسة لطلب التصحيح أو الحذف.
- يحفظ الموقع إعدادات تفضيل صغيرة في متصفحك فقط لتذكّر لغتك ومظهرك.`,
};
const TERMS = {
  bn: `## ব্যবহারের শর্তাবলি
- এই ওয়েবসাইটের তথ্য সাধারণ জ্ঞাতার্থে প্রদান করা হয়েছে। ভর্তি ও আর্থিক বিষয়ে চূড়ান্ত তথ্য মাদরাসার দফতর থেকে নিশ্চিত করে নিন।
- অনলাইনে আবেদন জমা দিলে ভর্তি নিশ্চিত হয় না; এটি শুধু সাক্ষাতের আবেদন।
- আবেদনে প্রদত্ত তথ্য সত্য ও সঠিক হতে হবে।
- হিজরি তারিখ গণনার ভিত্তিতে দেখানো হয়; চাঁদ দেখার ভিত্তিতে ভিন্ন হতে পারে।`,
  en: `## Terms of use
- Information on this website is provided for general guidance. Please confirm final admission and fee details with the madrasa office.
- Submitting an online application does not confirm admission; it is only a request for an interview.
- Information provided in applications must be true and accurate.
- Hijri dates are calculated and may differ from local moon sighting.`,
  ar: `## شروط الاستخدام
- المعلومات في هذا الموقع للإرشاد العام. يُرجى تأكيد تفاصيل القبول والرسوم النهائية مع مكتب المدرسة.
- تقديم الطلب عبر الإنترنت لا يعني تأكيد القبول؛ فهو طلب مقابلة فقط.
- يجب أن تكون البيانات المقدَّمة في الطلب صحيحة ودقيقة.
- التواريخ الهجرية محسوبة وقد تختلف عن رؤية الهلال المحلية.`,
};

function richPage(
  slug: string,
  titles: L3<string>,
  bodies: L3<string>,
  statuses: L3<Status>,
  extra: SeedSection[] = [],
  status: "draft" | "published" = "published",
): SeedPage {
  const tr: SeedPage["tr"] = {};
  const content: L3<Record<string, unknown>> = {};
  for (const l of ["bn", "en", "ar"] as const) {
    if (titles[l] && bodies[l]) {
      tr[l] = { title: titles[l]!, description: "", status: statuses[l] ?? "draft" };
      content[l] = { heading: "", body: bodies[l]! };
    }
  }
  return { slug, status, tr, sections: [{ type: "richtext", config: { width: "narrow" }, content }, ...extra] };
}

const docsSection = (bn: string, en: string, ar: string): SeedSection => ({
  type: "documents",
  config: { limit: 10 },
  content: { bn: { heading: bn }, en: { heading: en }, ar: { heading: ar } },
});

function buildPages(): SeedPage[] {
  return [
    HOME,
    richPage("about", { bn: "পরিচিতি", en: "About Baitur Rasul", ar: "عن المدرسة" }, { bn: ABOUT_BN, en: ABOUT_EN, ar: ABOUT_AR }, { bn: PUB, en: PUB, ar: PUB }),
    richPage("academics", { bn: "শিক্ষা কার্যক্রম ও একাডেমিক তথ্য" }, { bn: ACADEMICS_BN }, { bn: PUB }),
    richPage(
      "admission",
      { bn: "ভর্তি সংক্রান্ত তথ্য", en: "Admission information", ar: "معلومات القبول" },
      { bn: ADMISSION_BN, en: ADMISSION_EN, ar: ADMISSION_AR },
      { bn: PUB, en: "review", ar: "review" },
      [
        docsSection("ডাউনলোড", "Downloads", "التنزيلات"),
        {
          type: "cta",
          content: {
            bn: { heading: "সাক্ষাতের আবেদন", body: "অনলাইনে অভিভাবক-সাক্ষাৎ ফরম পূরণ করুন।", buttonLabel: "আবেদন করুন", buttonHref: "/admission/apply" },
            en: { heading: "Interview application", body: "Fill in the guardian interview form online.", buttonLabel: "Apply now", buttonHref: "/admission/apply" },
            ar: { heading: "طلب المقابلة", body: "املأ استمارة مقابلة ولي الأمر عبر الإنترنت.", buttonLabel: "قدّم الآن", buttonHref: "/admission/apply" },
          },
        },
      ],
    ),
    richPage("admission-rules", { bn: "দাখেলা সংক্রান্ত তথ্যাবলী ও নিয়মাবলি" }, { bn: RULES_BN }, { bn: PUB }),
    richPage(
      "interview",
      { bn: "অভিভাবক সাক্ষাৎ" },
      { bn: INTERVIEW_BN },
      { bn: PUB },
      [
        docsSection("ফরম ডাউনলোড", "Form download", "تنزيل الاستمارة"),
        {
          type: "cta",
          content: { bn: { heading: "অনলাইনে আবেদন", body: "পাঁচ ধাপের সহজ ফরম।", buttonLabel: "ফরম পূরণ করুন", buttonHref: "/admission/apply" } },
        },
      ],
    ),
    // Unpublished placeholders: the institution has not published this information yet.
    richPage(
      "history",
      { bn: "প্রতিষ্ঠানের ইতিহাস" },
      { bn: "## প্রতিষ্ঠানের ইতিহাস\nপ্রতিষ্ঠা: ১৪২৯ হিজরি মোতাবেক ২০০৮ ঈসাব্দ।\n\n(বিস্তারিত ইতিহাস প্রতিষ্ঠানের কাছ থেকে নিশ্চিত হয়ে যুক্ত করুন, তারপর পাতাটি প্রকাশ করুন।)" },
      { bn: "draft" },
      [],
      "draft",
    ),
    richPage(
      "vision-mission",
      { bn: "লক্ষ্য ও উদ্দেশ্য" },
      { bn: "## লক্ষ্য ও উদ্দেশ্য\n(প্রতিষ্ঠানের অনুমোদিত লক্ষ্য-উদ্দেশ্য এখানে যুক্ত করুন, তারপর পাতাটি প্রকাশ করুন।)" },
      { bn: "draft" },
      [],
      "draft",
    ),
    richPage("privacy", { bn: "গোপনীয়তা নীতি", en: "Privacy policy", ar: "سياسة الخصوصية" }, PRIVACY, { bn: PUB, en: PUB, ar: PUB }),
    richPage("terms", { bn: "ব্যবহারের শর্তাবলি", en: "Terms and conditions", ar: "الشروط والأحكام" }, TERMS, { bn: PUB, en: PUB, ar: PUB }),
  ];
}

async function seedContent() {
  for (const p of buildPages()) await insertPage(p);

  // Program
  const [prog] = await db
    .insert(entries)
    .values({ type: "program", slug: "madani-nesab", imageUrl: "/demo/library.jpg", featured: true, sortOrder: 1 })
    .returning();
  await db.insert(entryTranslations).values([
    { entryId: prog.id, locale: "bn", status: "published", title: "মাদানী নেসাব (কিতাব বিভাগ)", summary: "মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর সর্বাত্মক অনুসরণে পরিচালিত আবাসিক কিতাব বিভাগ।", body: "## মাদানী নেসাব\nশিক্ষার নেসাবের ক্ষেত্রে এবং তালীম, তারবিয়তসহ সকল ক্ষেত্রে মাদরাসাতুল মাদীনাহ (হযরতপুর, কেরানীগঞ্জ)-এর অনুসরণে এই বিভাগ পরিচালিত।\n\n- শুধু কিতাব বিভাগ।\n- শতভাগ আবাসিক।\n- ভর্তি শুধু ১ম বর্ষে।\n- ভর্তি সংক্রান্ত তথ্য অনুযায়ী পূর্ণ মাদানী নেসাব ৭ বছর।" },
    { entryId: prog.id, locale: "en", status: "published", title: "Madani Nesab (Kitab Division)", summary: "A residential Kitab division run in comprehensive adherence to Madrasatul Madinah (Hazratpur, Keraniganj).", body: "## Madani Nesab\nThis division follows Madrasatul Madinah (Hazratpur, Keraniganj) in curriculum, instruction and character-building.\n\n- Kitab division only.\n- Fully residential.\n- Admission in the 1st year only.\n- According to the admission information, the full Madani Nesab is 7 years." },
    { entryId: prog.id, locale: "ar", status: "published", title: "النِّصاب المدني (قسم الكتب)", summary: "قسم كتب داخلي يسير اتباعاً كاملاً على نهج مدرسة المدينة (هزرتبور، كيرانيغنج).", body: "## النِّصاب المدني\nيسير هذا القسم على نهج مدرسة المدينة (هزرتبور، كيرانيغنج) في المنهج والتعليم والتربية.\n\n- قسم الكتب فقط.\n- نظام داخلي كامل.\n- القبول في السنة الأولى فقط.\n- وفق معلومات القبول فإن النِّصاب المدني الكامل سبع سنوات." },
  ]);

  // Notice: admission schedule
  const [notice] = await db
    .insert(entries)
    .values({ type: "notice", slug: "admission-1447-48", featured: true, publishedAt: new Date() })
    .returning();
  await db.insert(entryTranslations).values([
    { entryId: notice.id, locale: "bn", status: "published", title: "১ম বর্ষে দাখেলা প্রক্রিয়া — ১৪৪৭/৪৮ হিজরি (২০২৬/২৭ ঈসাব্দ) শিক্ষাবর্ষ", summary: "সাক্ষাৎ ও দাখেলার তারিখ: ২৬–৩০ শা'বান, ১–২৫ রমযান ও ৬–৮ শাওয়াল। কোটা (১৫০ জন) পূরণ সাপেক্ষে।", body: "## সাক্ষাৎ ও দাখেলার তারিখ ও সময়\n- ২৬ শে শা'বান থেকে ৩০ শে শা'বান পর্যন্ত: প্রত্যহ সকাল ১০টা থেকে রাত ১০টা পর্যন্ত।\n- ১লা রমযান থেকে ২৫ শে রমযান পর্যন্ত: প্রত্যহ সকাল ১০:৩০টা থেকে বিকাল ৫টা পর্যন্ত।\n- ৬ ই শাওয়াল থেকে ৮ ই শাওয়াল পর্যন্ত: প্রত্যহ সকাল ১০টা থেকে রাত ১০টা পর্যন্ত।\n\n**বিঃ দ্রঃ** দাখেলার সময় ও তারিখ কোটা (১৫০ জন) পূরণ সাপেক্ষে। ১লা শা'বান থেকে সাক্ষাৎপর্ব শেষ করে ভর্তির সম্মতিপত্র গ্রহণ করা যাবে।\n\n## যোগাযোগ\n- ০১৩২৪৩৮২৭৮০\n- ০২-২২৩৩৭০১১২" },
    { entryId: notice.id, locale: "en", status: "review", title: "1st-year admission process — 1447/48 AH (2026/27 CE)", summary: "Interview and admission dates: 26–30 Sha'ban, 1–25 Ramadan and 6–8 Shawwal, subject to the 150-student quota.", body: "## Interview and admission dates\n- 26–30 Sha'ban: daily 10:00 am – 10:00 pm.\n- 1–25 Ramadan: daily 10:30 am – 5:00 pm.\n- 6–8 Shawwal: daily 10:00 am – 10:00 pm.\n\n**Note:** Subject to the quota (150) not being filled." },
    { entryId: notice.id, locale: "ar", status: "review", title: "إجراءات القبول في السنة الأولى — ١٤٤٧/٤٨ هـ (٢٠٢٦/٢٧ م)", summary: "مواعيد المقابلة والقبول: ٢٦–٣٠ شعبان، و١–٢٥ رمضان، و٦–٨ شوال، رهناً باكتمال حصة ١٥٠ طالباً.", body: "## مواعيد المقابلة والقبول\n- ٢٦–٣٠ شعبان: يومياً ١٠ صباحاً – ١٠ مساءً.\n- ١–٢٥ رمضان: يومياً ١٠:٣٠ صباحاً – ٥ مساءً.\n- ٦–٨ شوال: يومياً ١٠ صباحاً – ١٠ مساءً." },
  ]);

  // Gallery (demo stock photographs, clearly flagged)
  const cats = await db
    .insert(galleryCategories)
    .values([
      { slug: "study", title: { bn: "পড়াশোনা", en: "Study", ar: "الدراسة" }, sortOrder: 1 },
      { slug: "books", title: { bn: "কিতাব ও লাইব্রেরি", en: "Books & library", ar: "الكتب والمكتبة" }, sortOrder: 2 },
      { slug: "classroom", title: { bn: "শ্রেণিকক্ষ", en: "Classroom", ar: "الفصل الدراسي" }, sortOrder: 3 },
    ])
    .returning();
  const c = Object.fromEntries(cats.map((x) => [x.slug, x.id]));
  const demoAlt = (bn: string, en: string, ar: string) => ({ bn: `${bn} (ডেমো ছবি)`, en: `${en} (demo image)`, ar: `${ar} (صورة تجريبية)` });
  await db.insert(galleryImages).values([
    { categoryId: c.study, url: "/demo/study.jpg", isDemo: true, sortOrder: 1, alt: demoAlt("কুরআন পাঠরত শিক্ষার্থী", "Student reading the Qur'an", "طالب يقرأ القرآن"), caption: {} },
    { categoryId: c.study, url: "/demo/quran.jpg", isDemo: true, sortOrder: 2, alt: demoAlt("কুরআনের পাতা", "Pages of the Qur'an", "صفحات من القرآن"), caption: {} },
    { categoryId: c.study, url: "/demo/reading.jpg", isDemo: true, sortOrder: 3, alt: demoAlt("কুরআন অধ্যয়ন", "Studying the Qur'an", "دراسة القرآن"), caption: {} },
    { categoryId: c.books, url: "/demo/hero.jpg", isDemo: true, sortOrder: 4, alt: demoAlt("ইসলামী কিতাবের তাক", "Shelf of Islamic books", "رفّ كتب إسلامية"), caption: {} },
    { categoryId: c.books, url: "/demo/library.jpg", isDemo: true, sortOrder: 5, alt: demoAlt("লাইব্রেরিতে কিতাব", "Books in a library", "كتب في مكتبة"), caption: {} },
    { categoryId: c.classroom, url: "/demo/classroom.jpg", isDemo: true, sortOrder: 6, alt: demoAlt("কাঠের ডেস্কসহ শ্রেণিকক্ষ", "Classroom with wooden desks", "فصل بمقاعد خشبية"), caption: {} },
  ]);

  // Documents (official PDFs from baiturrasul.com)
  await db.insert(documents).values([
    { title: { bn: "ছাত্রসহ অভিভাবকের সাক্ষাৎ ফরম", en: "Guardian-with-student interview form", ar: "استمارة مقابلة ولي الأمر مع الطالب" }, description: { bn: "মূল পিডিএফ ফরম (১ পৃষ্ঠা)।", en: "Original PDF form (1 page).", ar: "الاستمارة الأصلية بصيغة PDF (صفحة واحدة)." }, url: "/documents/interview-form.pdf", category: "admission", sortOrder: 1 },
    { title: { bn: "দাখেলা সংক্রান্ত তথ্যাবলী (১৪৪৭/৪৮ হি.)", en: "Admission information (1447/48 AH)", ar: "معلومات القبول (١٤٤٧/٤٨ هـ)" }, description: { bn: "দাখেলা প্রক্রিয়া, নিয়মাবলি ও অর্থসংক্রান্ত তথ্য (৭ পৃষ্ঠা, বাংলা)।", en: "Admission process, rules and fees (7 pages, Bengali).", ar: "إجراءات القبول والقواعد والرسوم (٧ صفحات، بالبنغالية)." }, url: "/documents/admission-info-1447.pdf", category: "admission", sortOrder: 2 },
  ]);

  // Navigation
  const nav = async (menu: string, label: L3<string>, href: string, order: number, parentId?: number) => {
    const [r] = await db.insert(navItems).values({ menu, label, href, sortOrder: order, parentId: parentId ?? null }).returning();
    return r.id;
  };
  await nav("header", { bn: "মূলপাতা", en: "Home", ar: "الرئيسية" }, "/", 1);
  const about = await nav("header", { bn: "পরিচিতি", en: "About", ar: "عن المدرسة" }, "/about", 2);
  await nav("header", { bn: "প্রতিষ্ঠান পরিচিতি", en: "About Baitur Rasul", ar: "عن المدرسة" }, "/about", 1, about);
  await nav("header", { bn: "শিক্ষা কার্যক্রম", en: "Programs", ar: "البرامج" }, "/programs", 2, about);
  await nav("header", { bn: "একাডেমিক তথ্য", en: "Academic information", ar: "المعلومات الأكاديمية" }, "/academics", 3, about);
  const adm = await nav("header", { bn: "ভর্তি", en: "Admission", ar: "القبول" }, "/admission", 3);
  await nav("header", { bn: "ভর্তি সংক্রান্ত তথ্য", en: "Admission information", ar: "معلومات القبول" }, "/admission", 1, adm);
  await nav("header", { bn: "নিয়মাবলি", en: "Rules & conditions", ar: "القواعد والشروط" }, "/admission-rules", 2, adm);
  await nav("header", { bn: "অভিভাবক সাক্ষাৎ", en: "Guardian interview", ar: "مقابلة ولي الأمر" }, "/interview", 3, adm);
  await nav("header", { bn: "অনলাইন আবেদন", en: "Apply online", ar: "التقديم عبر الإنترنت" }, "/admission/apply", 4, adm);
  await nav("header", { bn: "ডাউনলোড", en: "Downloads", ar: "التنزيلات" }, "/documents", 5, adm);
  const nws = await nav("header", { bn: "নোটিশ ও সংবাদ", en: "News & notices", ar: "الأخبار والإعلانات" }, "/notices", 4);
  await nav("header", { bn: "নোটিশ", en: "Notices", ar: "الإعلانات" }, "/notices", 1, nws);
  await nav("header", { bn: "সংবাদ", en: "News", ar: "الأخبار" }, "/news", 2, nws);
  await nav("header", { bn: "অনুষ্ঠান", en: "Events", ar: "الفعاليات" }, "/events", 3, nws);
  await nav("header", { bn: "গ্যালারি", en: "Gallery", ar: "معرض الصور" }, "/gallery", 5);
  const ct = await nav("header", { bn: "যোগাযোগ", en: "Contact", ar: "تواصل" }, "/contact", 6);
  await nav("header", { bn: "যোগাযোগ", en: "Contact", ar: "تواصل" }, "/contact", 1, ct);
  await nav("header", { bn: "অবস্থান ও যাতায়াত", en: "Location & directions", ar: "الموقع والاتجاهات" }, "/location", 2, ct);

  await nav("footer", { bn: "পরিচিতি", en: "About", ar: "عن المدرسة" }, "/about", 1);
  await nav("footer", { bn: "ভর্তি সংক্রান্ত তথ্য", en: "Admission information", ar: "معلومات القبول" }, "/admission", 2);
  await nav("footer", { bn: "ডাউনলোড", en: "Downloads", ar: "التنزيلات" }, "/documents", 3);
  await nav("footer", { bn: "অবস্থান ও যাতায়াত", en: "Location", ar: "الموقع" }, "/location", 4);
  await nav("footer", { bn: "গোপনীয়তা নীতি", en: "Privacy policy", ar: "سياسة الخصوصية" }, "/privacy", 5);
  await nav("footer", { bn: "ব্যবহারের শর্তাবলি", en: "Terms and conditions", ar: "الشروط والأحكام" }, "/terms", 6);
}

export async function seedDatabase() {
  await seedRoles();
  await seedSettings();
  const [{ n }] = await db.select({ n: count() }).from(pages);
  const done = await db.select().from(siteSettings).where(eq(siteSettings.key, "seed_version")).limit(1);
  if (done.length === 0) {
    if (n === 0) await seedContent();
    await db.insert(siteSettings).values({ key: "seed_version", value: { v: 1 } }).onConflictDoNothing();
  }
}
