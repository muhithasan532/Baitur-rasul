/**
 * Page-builder section registry (shared by the public renderer and the admin editor).
 * `fields` are translatable (stored per locale); `config` fields are language-neutral.
 */
export type FieldKind = "text" | "textarea" | "richtext" | "items";
export type FieldDef = { key: string; label: string; kind: FieldKind; items?: FieldDef[] };
export type ConfigDef = {
  key: string;
  label: string;
  kind: "image" | "number" | "select";
  options?: { value: string; label: string }[];
  default?: unknown;
};
export type SectionTypeDef = {
  label: string;
  description: string;
  fields: FieldDef[];
  config: ConfigDef[];
};

const f = (key: string, label: string, kind: FieldKind = "text", items?: FieldDef[]): FieldDef => ({
  key,
  label,
  kind,
  items,
});

export const SECTION_TYPES: Record<string, SectionTypeDef> = {
  hero: {
    label: "Hero",
    description: "Large intro banner with headline and call-to-action buttons.",
    fields: [
      f("eyebrow", "Eyebrow text"),
      f("heading", "Heading"),
      f("subheading", "Introduction", "textarea"),
      f("primaryLabel", "Primary button label"),
      f("primaryHref", "Primary button link"),
      f("secondaryLabel", "Secondary button label"),
      f("secondaryHref", "Secondary button link"),
      f("imageAlt", "Image alt text"),
    ],
    config: [{ key: "image", label: "Background image", kind: "image" }],
  },
  intro: {
    label: "Text + image",
    description: "Institutional overview with an image and a Read More link.",
    fields: [
      f("heading", "Heading"),
      f("body", "Text", "richtext"),
      f("readMoreLabel", "Read more label"),
      f("readMoreHref", "Read more link"),
      f("imageAlt", "Image alt text"),
    ],
    config: [
      { key: "image", label: "Image", kind: "image" },
      {
        key: "imagePosition",
        label: "Image position",
        kind: "select",
        options: [
          { value: "start", label: "Start" },
          { value: "end", label: "End" },
        ],
        default: "end",
      },
    ],
  },
  programs: {
    label: "Programs (auto)",
    description: "Cards generated from the Programs content type.",
    fields: [f("heading", "Heading"), f("subheading", "Subheading", "textarea"), f("viewAllLabel", "View all label")],
    config: [{ key: "limit", label: "Max items", kind: "number", default: 6 }],
  },
  features: {
    label: "Feature cards",
    description: "“Why choose us” style cards with a short title and text.",
    fields: [
      f("heading", "Heading"),
      f("subheading", "Subheading", "textarea"),
      f("items", "Cards", "items", [f("title", "Title"), f("text", "Text", "textarea")]),
    ],
    config: [],
  },
  stats: {
    label: "Statistics",
    description: "Numbers and facts (values are editable per language).",
    fields: [
      f("heading", "Heading"),
      f("items", "Statistics", "items", [f("value", "Value"), f("label", "Label"), f("note", "Note")]),
    ],
    config: [],
  },
  news: {
    label: "News & notices (auto)",
    description: "Latest notices and news from the content library.",
    fields: [f("heading", "Heading"), f("subheading", "Subheading", "textarea"), f("viewAllLabel", "View all label")],
    config: [
      { key: "limit", label: "Max items", kind: "number", default: 4 },
      {
        key: "source",
        label: "Source",
        kind: "select",
        options: [
          { value: "both", label: "News + notices" },
          { value: "news", label: "News only" },
          { value: "notice", label: "Notices only" },
        ],
        default: "both",
      },
    ],
  },
  events: {
    label: "Events (auto)",
    description: "Upcoming and recent events.",
    fields: [f("heading", "Heading"), f("subheading", "Subheading", "textarea"), f("viewAllLabel", "View all label")],
    config: [{ key: "limit", label: "Max items", kind: "number", default: 3 }],
  },
  gallery: {
    label: "Gallery (auto)",
    description: "Filterable gallery with lightbox.",
    fields: [f("heading", "Heading"), f("subheading", "Subheading", "textarea"), f("viewAllLabel", "View all label")],
    config: [{ key: "limit", label: "Max images", kind: "number", default: 6 }],
  },
  documents: {
    label: "Documents (auto)",
    description: "Download list from the Documents library.",
    fields: [f("heading", "Heading"), f("subheading", "Subheading", "textarea")],
    config: [{ key: "limit", label: "Max items", kind: "number", default: 10 }],
  },
  cta: {
    label: "Call to action",
    description: "Prominent banner (e.g. admission).",
    fields: [
      f("heading", "Heading"),
      f("body", "Text", "textarea"),
      f("buttonLabel", "Button label"),
      f("buttonHref", "Button link"),
      f("secondaryLabel", "Secondary label"),
      f("secondaryHref", "Secondary link"),
    ],
    config: [],
  },
  location: {
    label: "Location map",
    description: "Interactive map using the map settings.",
    fields: [f("heading", "Heading"), f("body", "Text", "textarea")],
    config: [],
  },
  richtext: {
    label: "Rich text",
    description: "Headings, paragraphs, lists and simple tables.",
    fields: [f("heading", "Heading"), f("body", "Text", "richtext")],
    config: [
      {
        key: "width",
        label: "Width",
        kind: "select",
        options: [
          { value: "narrow", label: "Narrow (reading)" },
          { value: "wide", label: "Wide" },
        ],
        default: "narrow",
      },
    ],
  },
};

export const SECTION_TYPE_KEYS = Object.keys(SECTION_TYPES);

export type SectionData = {
  id?: number;
  type: string;
  enabled: boolean;
  config: Record<string, unknown>;
  content: Record<"bn" | "en" | "ar", Record<string, unknown>>;
};
