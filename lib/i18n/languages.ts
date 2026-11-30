export const SUPPORTED_LANGUAGES = [
  "en",
  "hi",
  "as",
  "bn",
  "kha",
  "mni",
  "nag",
  "ta",
  "mr",
] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const LANG_COOKIE = "neurovia-lang";
export const LANG_STORAGE_KEY = "neurovia_preferred_language";
export const LANG_CHANGE_EVENT = "neurovia-lang-change";

export interface LanguageMeta {
  code: Language;
  name: string;
  label: string;
  native: string;
  nativeName: string;
  script: string;
  dir: "ltr" | "rtl";
  locale: string;
}

export const LANGUAGES_META: Record<Language, Omit<LanguageMeta, "code">> = {
  en: {
    name: "English",
    label: "English",
    native: "English",
    nativeName: "English",
    script: "Latin",
    dir: "ltr",
    locale: "en-IN",
  },
  hi: {
    name: "Hindi",
    label: "Hindi",
    native: "हिन्दी",
    nativeName: "हिन्दी",
    script: "Devanagari",
    dir: "ltr",
    locale: "hi-IN",
  },
  as: {
    name: "Assamese",
    label: "Assamese",
    native: "অসমীয়া",
    nativeName: "অসমীয়া",
    script: "Assamese",
    dir: "ltr",
    locale: "as-IN",
  },
  bn: {
    name: "Bengali",
    label: "Bengali",
    native: "বাংলা",
    nativeName: "বাংলা",
    script: "Bengali",
    dir: "ltr",
    locale: "bn-IN",
  },
  kha: {
    name: "Khasi",
    label: "Khasi",
    native: "Ka Ktien Khasi",
    nativeName: "Khasi",
    script: "Latin",
    dir: "ltr",
    locale: "en-IN",
  },
  mni: {
    name: "Meitei (Manipuri)",
    label: "Meitei (Manipuri)",
    native: "মৈতৈলোন্ (Meitei)",
    nativeName: "মৈতৈলোন্",
    script: "Bengali / Meetei Mayek",
    dir: "ltr",
    locale: "bn-IN",
  },
  nag: {
    name: "Nagamese",
    label: "Nagamese",
    native: "Nagamese",
    nativeName: "Nagamese",
    script: "Latin",
    dir: "ltr",
    locale: "en-IN",
  },
  ta: {
    name: "Tamil",
    label: "Tamil",
    native: "தமிழ்",
    nativeName: "தமிழ்",
    script: "Tamil",
    dir: "ltr",
    locale: "ta-IN",
  },
  mr: {
    name: "Marathi",
    label: "Marathi",
    native: "मराठी",
    nativeName: "मराठी",
    script: "Devanagari",
    dir: "ltr",
    locale: "mr-IN",
  },
};

export const LOCALE_BY_LANGUAGE: Record<Language, string> = {
  en: "en-IN",
  hi: "hi-IN",
  as: "as-IN",
  bn: "bn-IN",
  kha: "en-IN",
  mni: "bn-IN",
  nag: "en-IN",
  ta: "ta-IN",
  mr: "mr-IN",
};

export function isValidLanguage(code: string | null | undefined): code is Language {
  if (!code) return false;
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

export function normalizeLanguage(code: string | null | undefined, fallback: Language = "en"): Language {
  if (!code) return fallback;
  if (isValidLanguage(code)) return code;
  const base = code.trim().toLowerCase().split(/[-_]/)[0];
  return isValidLanguage(base) ? base : fallback;
}

export function getClientLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${LANG_COOKIE}=([^;]+)`));
    if (match) {
      const decoded = decodeURIComponent(match[1]);
      if (isValidLanguage(decoded)) return decoded;
    }
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (isValidLanguage(stored)) return stored;
    const docLang = document.documentElement.lang;
    if (isValidLanguage(docLang)) return docLang;
  } catch {
    // Ignore storage access restrictions
  }
  return "en";
}

export function setLanguageCookie(lang: Language): void {
  if (typeof window === "undefined" || !isValidLanguage(lang)) return;
  try {
    const maxAge = 60 * 60 * 24 * 365;
    document.cookie = `${LANG_COOKIE}=${encodeURIComponent(lang)}; path=/; max-age=${maxAge}; SameSite=Lax`;
    localStorage.setItem(LANG_STORAGE_KEY, lang);
    document.documentElement.lang = lang;
    window.dispatchEvent(new CustomEvent(LANG_CHANGE_EVENT, { detail: lang }));
  } catch {
    // Ignore storage access restrictions
  }
}
