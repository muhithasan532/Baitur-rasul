/** Shared (client + server) validation for the admission/interview application. */
import { z } from "zod";

const digitsMap: Record<string, string> = {};
"০১২৩৪৫৬৭৮৯".split("").forEach((c, i) => (digitsMap[c] = String(i)));
"٠١٢٣٤٥٦٧٨٩".split("").forEach((c, i) => (digitsMap[c] = String(i)));

/** Convert Bengali / Arabic-Indic digits to ASCII digits. */
export function normalizeDigits(s: string): string {
  return s.replace(/[০-৯٠-٩]/g, (c) => digitsMap[c] ?? c);
}

const text = (max = 200) => z.string().trim().max(max).default("");
const req = (max = 200) => z.string().trim().min(1, "required").max(max);

export const HIFZ_STATUSES = ["none", "complete", "partial"] as const;

export const applicationSchema = z.object({
  // Step 1 — guardian (form questions 1–5)
  guardianName: req(120),
  houseNo: text(80),
  roadArea: text(160),
  postOffice: text(100),
  thana: text(100),
  district: req(100),
  division: text(100),
  occupation: text(120),
  workAddress: text(250),
  phoneA: z
    .string()
    .trim()
    .min(1, "required")
    .refine((v) => /^\+?\d{6,15}$/.test(normalizeDigits(v).replace(/[\s()-]/g, "")), "phone"),
  phoneB: z
    .string()
    .trim()
    .max(30)
    .default("")
    .refine((v) => v === "" || /^\+?\d{6,15}$/.test(normalizeDigits(v).replace(/[\s()-]/g, "")), "phone"),
  // Step 2 — student (question 6)
  studentName: req(120),
  age: z
    .string()
    .trim()
    .min(1, "required")
    .refine((v) => {
      const n = Number(normalizeDigits(v));
      return Number.isInteger(n) && n >= 3 && n <= 40;
    }, "age"),
  dob: z.string().trim().default(""),
  // Step 3 — education (questions 7–10)
  maktabInstitution: text(200),
  maktabYear: text(20),
  maktabAddress: text(250),
  hifzStatus: z.enum(HIFZ_STATUSES).default("none"),
  hifzInstitution: text(200),
  hifzYear: text(20),
  hifzAddress: text(250),
  paraAmount: text(30),
  partialYear: text(20),
  lastInstitution: text(200),
  lastInstitutionAddress: text(250),
  otherEducation: text(250),
  otherEducationYear: text(20),
  // Step 4 — interview question & declaration (question 11)
  nesabIdea: text(1500),
  agree: z.literal(true, { message: "agree" }),
  signature: req(120),
  // honeypot — must stay empty
  website: z.string().max(0).optional().default(""),
});

export type ApplicationInput = z.input<typeof applicationSchema>;
export type ApplicationData = z.output<typeof applicationSchema>;

export const STEP_FIELDS: (keyof ApplicationInput)[][] = [
  ["guardianName", "houseNo", "roadArea", "postOffice", "thana", "district", "division", "occupation", "workAddress", "phoneA", "phoneB"],
  ["studentName", "age", "dob"],
  ["maktabInstitution", "maktabYear", "maktabAddress", "hifzStatus", "hifzInstitution", "hifzYear", "hifzAddress", "paraAmount", "partialYear", "lastInstitution", "lastInstitutionAddress", "otherEducation", "otherEducationYear"],
  ["nesabIdea", "agree", "signature"],
  [],
];

export const EMPTY_APPLICATION: Record<string, string | boolean> = {
  guardianName: "",
  houseNo: "",
  roadArea: "",
  postOffice: "",
  thana: "",
  district: "",
  division: "",
  occupation: "",
  workAddress: "",
  phoneA: "",
  phoneB: "",
  studentName: "",
  age: "",
  dob: "",
  maktabInstitution: "",
  maktabYear: "",
  maktabAddress: "",
  hifzStatus: "none",
  hifzInstitution: "",
  hifzYear: "",
  hifzAddress: "",
  paraAmount: "",
  partialYear: "",
  lastInstitution: "",
  lastInstitutionAddress: "",
  otherEducation: "",
  otherEducationYear: "",
  nesabIdea: "",
  agree: false,
  signature: "",
  website: "",
};
