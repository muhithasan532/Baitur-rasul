import type { Locale } from "../config";
import en, { type Dict } from "./en";
import bn from "./bn";
import ar from "./ar";

const dictionaries: Record<Locale, Dict> = { bn, en, ar };

export function getDict(locale: Locale): Dict {
  return dictionaries[locale] ?? bn;
}
export type { Dict };
