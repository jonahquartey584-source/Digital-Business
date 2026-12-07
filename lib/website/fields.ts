import type { SiteFieldDef, SiteFieldType } from "@/lib/supabase/types";

export interface FieldGroup {
  title: string;
  description?: string;
  fields: SiteFieldDef[];
}

const f = (key: string, label: string, type: SiteFieldType = "text"): SiteFieldDef => ({
  key,
  label,
  type,
});

/**
 * The fields every client site gets. The live website binds to these keys
 * (e.g. <span data-qp="phone">) via public/qp-site.js.
 */
export const STANDARD_GROUPS: FieldGroup[] = [
  {
    title: "Announcement banner",
    description:
      "A message shown across the top of your site — offers, holiday closures, news. Leave empty to hide it.",
    fields: [f("announcement", "Announcement text"), f("announcement_link", "Announcement link (optional)", "url")],
  },
  {
    title: "Business details",
    fields: [
      f("business_name", "Business name"),
      f("tagline", "Tagline"),
      f("about", "About us", "textarea"),
      f("logo_url", "Logo", "image"),
    ],
  },
  {
    title: "Contact",
    fields: [
      f("phone", "Phone number"),
      f("whatsapp", "WhatsApp number"),
      f("email", "Email address"),
      f("address", "Address", "textarea"),
      f("map_url", "Google Maps link", "url"),
    ],
  },
  {
    title: "Opening hours",
    description: 'Type the hours as you want them shown, e.g. "9:00am – 6:00pm" or "Closed".',
    fields: [
      f("hours_mon", "Monday"),
      f("hours_tue", "Tuesday"),
      f("hours_wed", "Wednesday"),
      f("hours_thu", "Thursday"),
      f("hours_fri", "Friday"),
      f("hours_sat", "Saturday"),
      f("hours_sun", "Sunday"),
      f("hours_note", "Hours note (e.g. bank holidays)"),
    ],
  },
  {
    title: "Social links",
    fields: [
      f("instagram", "Instagram link", "url"),
      f("facebook", "Facebook link", "url"),
      f("tiktok", "TikTok link", "url"),
      f("google_reviews", "Google reviews link", "url"),
    ],
  },
  {
    title: "Search (SEO)",
    description: "What Google shows for your site in search results.",
    fields: [f("seo_title", "Page title"), f("seo_description", "Page description", "textarea")],
  },
];

export const STANDARD_KEYS = new Set(
  STANDARD_GROUPS.flatMap((g) => g.fields.map((x) => x.key))
);

export const FIELD_TYPES: SiteFieldType[] = ["text", "textarea", "url", "image"];

export const MAX_FIELD_LENGTH = 4000;

/** Keys must be safe to use as an HTML attribute value and JSON key. */
export function isValidFieldKey(key: string): boolean {
  return /^[a-z][a-z0-9_]{0,39}$/.test(key);
}

/**
 * Parses the admin's "one field per line" syntax: `key | Label | type`
 * (label and type optional). Returns defs plus a list of lines it rejected.
 */
export function parseFieldDefs(input: string): { defs: SiteFieldDef[]; errors: string[] } {
  const defs: SiteFieldDef[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const raw of input.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const [keyPart, labelPart, typePart] = line.split("|").map((s) => s.trim());
    const key = keyPart.toLowerCase();
    if (!isValidFieldKey(key)) {
      errors.push(`"${keyPart}" isn't a valid key (lowercase letters, numbers, underscores; start with a letter).`);
      continue;
    }
    if (STANDARD_KEYS.has(key) || seen.has(key)) {
      errors.push(`"${key}" is already used.`);
      continue;
    }
    const type = (FIELD_TYPES as string[]).includes(typePart ?? "")
      ? (typePart as SiteFieldType)
      : "text";
    seen.add(key);
    defs.push({ key, label: labelPart || key, type });
  }
  return { defs, errors };
}

export function serializeFieldDefs(defs: SiteFieldDef[]): string {
  return defs.map((d) => `${d.key} | ${d.label} | ${d.type}`).join("\n");
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
