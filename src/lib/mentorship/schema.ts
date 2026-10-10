// Shared between the client form and the server action, so both sides
// enforce exactly the same rules. Keep this file free of server-only imports.

export const FRONTEND_LEVELS = [
  { value: "beginner", label: "Yeni başlıyorum." },
  { value: "html_css_js", label: "Temel HTML, CSS ve JavaScript biliyorum." },
  { value: "learning_react", label: "React öğreniyorum." },
  { value: "react_projects", label: "React ile küçük projeler geliştirdim." },
] as const;

export const WEEKLY_HOURS = [
  { value: "3-5", label: "3–5 saat" },
  { value: "5-10", label: "5–10 saat" },
  { value: "10-15", label: "10–15 saat" },
  { value: "15+", label: "15+ saat" },
] as const;

export type FrontendLevel = (typeof FRONTEND_LEVELS)[number]["value"];
export type WeeklyHours = (typeof WEEKLY_HOURS)[number]["value"];

export const FULL_NAME_MAX = 100;
export const LINKEDIN_URL_MAX = 200;
export const TEXT_MIN = 20;

export const TEXT_LIMITS = {
  frontendGoal: 1000,
  motivation: 1500,
  sixMonthGoal: 1000,
  scheduleObstacles: 1000,
} as const;

export type TextField = keyof typeof TEXT_LIMITS;

/** Raw values as they come out of the form. */
export type MentorshipFormValues = {
  fullName: string;
  linkedinUrl: string;
  frontendLevel: string;
  weeklyHours: string;
  frontendGoal: string;
  motivation: string;
  sixMonthGoal: string;
  scheduleObstacles: string;
  commitmentAccepted: boolean;
};

export type MentorshipField = keyof MentorshipFormValues;

/** Validated, normalized application ready to be stored. */
export type MentorshipApplication = {
  fullName: string;
  linkedinUrl: string;
  frontendLevel: FrontendLevel;
  weeklyHours: WeeklyHours;
  frontendGoal: string;
  motivation: string;
  sixMonthGoal: string;
  scheduleObstacles: string;
  commitmentAccepted: true;
};

export type FieldErrors = Partial<Record<MentorshipField, string>>;

export type ValidationResult =
  | { ok: true; data: MentorshipApplication }
  | { ok: false; errors: FieldErrors };

/** Field order on the page; used to focus the first invalid field. */
export const FIELD_ORDER: readonly MentorshipField[] = [
  "fullName",
  "linkedinUrl",
  "frontendLevel",
  "weeklyHours",
  "frontendGoal",
  "motivation",
  "sixMonthGoal",
  "scheduleObstacles",
  "commitmentAccepted",
];

export const EMPTY_FORM_VALUES: MentorshipFormValues = {
  fullName: "",
  linkedinUrl: "",
  frontendLevel: "",
  weeklyHours: "",
  frontendGoal: "",
  motivation: "",
  sixMonthGoal: "",
  scheduleObstacles: "",
  commitmentAccepted: false,
};

const LINKEDIN_HOST = /^([a-z]{2,3}\.)?linkedin\.com$/;
const LINKEDIN_SLUG = /^[\p{L}\p{N}_-]{3,100}$/u;

/**
 * Accepts personal profile URLs only (linkedin.com/in/<slug>) and returns a
 * canonical `https://www.linkedin.com/in/<slug>` form, or null if invalid.
 */
export function normalizeLinkedinUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > LINKEDIN_URL_MAX) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  if (!LINKEDIN_HOST.test(url.hostname.toLowerCase())) return null;

  const match = /^\/in\/([^/]+)\/?$/.exec(url.pathname);
  if (!match) return null;

  let slug: string;
  try {
    slug = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  if (!LINKEDIN_SLUG.test(slug)) return null;

  return `https://www.linkedin.com/in/${encodeURIComponent(slug)}`;
}

function isFrontendLevel(value: string): value is FrontendLevel {
  return FRONTEND_LEVELS.some((option) => option.value === value);
}

function isWeeklyHours(value: string): value is WeeklyHours {
  return WEEKLY_HOURS.some((option) => option.value === value);
}

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value : "";
}

function validateText(value: string, max: number): string | undefined {
  if (!value) return "Bu alan zorunludur.";
  if (value.length < TEXT_MIN)
    return `Lütfen biraz daha detay ver (en az ${TEXT_MIN} karakter).`;
  if (value.length > max) return `En fazla ${max} karakter yazabilirsin.`;
  return undefined;
}

/** Validates untrusted input. Text values are trimmed before checks. */
export function validateApplication(input: unknown): ValidationResult {
  const source =
    typeof input === "object" && input !== null
      ? (input as Record<string, unknown>)
      : {};

  const errors: FieldErrors = {};

  const fullName = readString(source, "fullName").trim();
  if (!fullName) errors.fullName = "Adını ve soyadını yazmalısın.";
  else if (fullName.length < 2) errors.fullName = "Adın ve soyadın çok kısa.";
  else if (fullName.length > FULL_NAME_MAX)
    errors.fullName = `En fazla ${FULL_NAME_MAX} karakter yazabilirsin.`;

  const rawLinkedin = readString(source, "linkedinUrl");
  const linkedinUrl = normalizeLinkedinUrl(rawLinkedin);
  if (!rawLinkedin.trim()) errors.linkedinUrl = "LinkedIn profilini eklemelisin.";
  else if (!linkedinUrl)
    errors.linkedinUrl =
      "Geçerli bir LinkedIn profil adresi gir (ör. https://www.linkedin.com/in/kullanici-adi).";

  const frontendLevel = readString(source, "frontendLevel");
  if (!isFrontendLevel(frontendLevel))
    errors.frontendLevel = "Frontend seviyeni seçmelisin.";

  const weeklyHours = readString(source, "weeklyHours");
  if (!isWeeklyHours(weeklyHours))
    errors.weeklyHours = "Haftada ayırabileceğin süreyi seçmelisin.";

  const texts = {} as Record<TextField, string>;
  for (const field of Object.keys(TEXT_LIMITS) as TextField[]) {
    const value = readString(source, field).trim();
    const error = validateText(value, TEXT_LIMITS[field]);
    if (error) errors[field] = error;
    texts[field] = value;
  }

  if (source.commitmentAccepted !== true)
    errors.commitmentAccepted =
      "Başvuru yapabilmek için çalışma taahhüdünü kabul etmelisin.";

  if (
    Object.keys(errors).length > 0 ||
    !linkedinUrl ||
    !isFrontendLevel(frontendLevel) ||
    !isWeeklyHours(weeklyHours)
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      fullName,
      linkedinUrl,
      frontendLevel,
      weeklyHours,
      ...texts,
      commitmentAccepted: true,
    },
  };
}
