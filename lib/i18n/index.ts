/**
 * Neurovia Centralized Internationalization (i18n) Engine
 * Supported Languages: English, Hindi, Assamese, Bengali, Khasi, Meitei, Nagamese, Tamil, Marathi
 */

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

export interface LanguageMeta {
  code: Language;
  label: string;
  nativeName: string;
  direction?: "ltr" | "rtl";
  fontClass?: string;
}

export const LANGUAGES_META: Record<Language, LanguageMeta> = {
  en: { code: "en", label: "English", nativeName: "English" },
  hi: { code: "hi", label: "Hindi", nativeName: "हिंदी" },
  as: { code: "as", label: "Assamese", nativeName: "অসমীয়া" },
  bn: { code: "bn", label: "Bengali", nativeName: "বাংলা" },
  kha: { code: "kha", label: "Khasi", nativeName: "Khasi" },
  mni: { code: "mni", label: "Meitei", nativeName: "মৈতৈলোন্" },
  nag: { code: "nag", label: "Nagamese", nativeName: "Nagamese" },
  ta: { code: "ta", label: "Tamil", nativeName: "தமிழ்" },
  mr: { code: "mr", label: "Marathi", nativeName: "मराठी" },
};

export function isValidLanguage(code: string): code is Language {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

export function getClientLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const match = document.cookie.match(new RegExp(`(^|;\\s*)${LANG_COOKIE}=([^;]+)`));
    if (match && isValidLanguage(match[2])) {
      return match[2] as Language;
    }
    const stored = localStorage.getItem("neurovia_preferred_language");
    if (stored && isValidLanguage(stored)) {
      return stored as Language;
    }
  } catch {
    // ignore
  }
  return "en";
}

export function setLanguageCookie(lang: Language): void {
  if (typeof window === "undefined") return;
  const maxAge = 60 * 60 * 24 * 365; // 1 year
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${maxAge}; SameSite=Lax`;
  try {
    localStorage.setItem("neurovia_preferred_language", lang);
    document.documentElement.lang = lang;
  } catch {
    // ignore
  }
}
