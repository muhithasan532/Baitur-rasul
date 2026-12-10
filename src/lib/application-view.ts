import type { Dict } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { formatDate, type DateSettings } from "./datetime";

type Data = Record<string, unknown>;
export type Group = { title: string; rows: [string, string][] };

const s = (d: Data, k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");

/** Turns stored application data into labelled groups that mirror the original paper form. */
export function applicationGroups(data: Data, dict: Dict, locale: Locale, ds: DateSettings): Group[] {
  const f = dict.form;
  const join = (...k: string[]) => k.map((x) => s(data, x)).filter(Boolean).join(" · ");
  const hifz = s(data, "hifzStatus");
  const g: Group[] = [
    {
      title: f.guardianTitle,
      rows: [
        ["১. " + f.guardianName, s(data, "guardianName")],
        ["২. " + f.address, [s(data, "houseNo"), s(data, "roadArea"), s(data, "postOffice"), s(data, "thana"), s(data, "district"), s(data, "division")].filter(Boolean).join(", ")],
        ["৩. " + f.occupation, s(data, "occupation")],
        ["৪. " + f.workAddress, s(data, "workAddress")],
        ["৫. " + f.contactNumbers, [s(data, "phoneA"), s(data, "phoneB")].filter(Boolean).join(" / ")],
      ],
    },
    {
      title: f.studentTitle,
      rows: [
        ["৬. " + f.studentName, s(data, "studentName")],
        [f.age, s(data, "age")],
        [f.dob, s(data, "dob") ? formatDate(`${s(data, "dob")}T12:00:00Z`, locale, { ...ds, timezone: "UTC" }) : ""],
      ],
    },
    {
      title: f.educationTitle,
      rows: [
        ["৭. " + f.maktabInstitution, join("maktabInstitution", "maktabYear", "maktabAddress")],
        [f.hifzStatus, hifz === "complete" ? f.hifzComplete : hifz === "partial" ? f.hifzPartial : f.hifzNone],
        ...(hifz === "complete" ? ([["৮. " + f.hifzInstitution, join("hifzInstitution", "hifzYear", "hifzAddress")]] as [string, string][]) : []),
        ...(hifz === "partial" ? ([["৯. " + f.partialHeading, join("paraAmount", "partialYear", "lastInstitution", "lastInstitutionAddress")]] as [string, string][]) : []),
        ["১০. " + f.otherEducation, join("otherEducation", "otherEducationYear")],
      ],
    },
    {
      title: f.interviewTitle,
      rows: [
        ["১১. " + f.nesabIdea, s(data, "nesabIdea")],
        [f.declarationTitle, data.declarationAccepted ? dict.common.yes : dict.common.no],
        [f.signature, s(data, "signature")],
      ],
    },
  ];
  return g;
}
