"use client";

import { useState, useEffect, useCallback } from "react";
import {
  SUPPORTED_LANGUAGES,
  LANGUAGES_META,
  LOCALE_BY_LANGUAGE,
  LANG_COOKIE,
  LANG_STORAGE_KEY,
  LANG_CHANGE_EVENT,
  isValidLanguage,
  normalizeLanguage,
  getClientLanguage,
  setLanguageCookie,
  type Language,
} from "./languages";
import type { TranslationDictionary } from "./types";
import { en } from "./dictionaries/en";
import { hi } from "./dictionaries/hi";
import { as } from "./dictionaries/as";
import { bn } from "./dictionaries/bn";
import { ta } from "./dictionaries/ta";
import { mr } from "./dictionaries/mr";
import { kha } from "./dictionaries/kha";
import { mni } from "./dictionaries/mni";
import { nag } from "./dictionaries/nag";

export * from "./languages";
export * from "./types";

export const dictionaries: Record<Language, TranslationDictionary> = {
  en,
  hi,
  as,
  bn,
  ta,
  mr,
  kha,
  mni,
  nag,
};

export function getDictionary(lang: string | null | undefined): TranslationDictionary {
  const code = normalizeLanguage(lang, "en");
  return dictionaries[code] || dictionaries.en;
}

export async function loadDictionary(lang: string | null | undefined): Promise<TranslationDictionary> {
  return getDictionary(lang);
}

export function interpolate(
  template: string,
  vars?: Record<string, string | number | boolean | null | undefined>
): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const val = vars[key];
    return val === null || val === undefined ? "" : String(val);
  });
}

export function pluralize(
  count: number,
  forms: { zero?: string; one: string; other: string }
): string {
  if (count === 0 && forms.zero !== undefined) return forms.zero;
  return count === 1 ? forms.one : forms.other;
}

function getNestedValue(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr && typeof curr === "object" && part in (curr as Record<string, unknown>)) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return curr;
}

export function tKey(
  lang: Language,
  path: string,
  vars?: Record<string, string | number | boolean | null | undefined>
): string {
  const dict = getDictionary(lang);
  let raw = getNestedValue(dict, path);
  if (typeof raw !== "string") {
    raw = getNestedValue(dictionaries.en, path);
  }
  if (typeof raw !== "string") return path;
  return interpolate(raw, vars);
}

export function formatDate(
  lang: Language,
  date: Date | number | string,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return String(date);
  const locale = LOCALE_BY_LANGUAGE[lang] || "en-IN";
  try {
    return new Intl.DateTimeFormat(locale, options).format(d);
  } catch {
    return new Intl.DateTimeFormat("en-IN", options).format(d);
  }
}

export function formatTime(
  lang: Language,
  date: Date | number | string,
  options?: Intl.DateTimeFormatOptions
): string {
  return formatDate(lang, date, {
    hour: "numeric",
    minute: "2-digit",
    ...options,
  });
}

export function formatDateTime(
  lang: Language,
  date: Date | number | string,
  options?: Intl.DateTimeFormatOptions
): string {
  return formatDate(lang, date, {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  });
}

export function formatNumber(
  lang: Language,
  value: number,
  options?: Intl.NumberFormatOptions
): string {
  const locale = LOCALE_BY_LANGUAGE[lang] || "en-IN";
  try {
    return new Intl.NumberFormat(locale, options).format(value);
  } catch {
    return new Intl.NumberFormat("en-IN", options).format(value);
  }
}

export function formatCurrencyINR(lang: Language, amount: number): string {
  return formatNumber(lang, amount, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
}

export function translateApiError(lang: Language, message: string | null | undefined): string {
  if (!message) return getDictionary(lang).errors.somethingWentWrong;
  const map = getDictionary(lang).apiErrors;
  if (map[message]) return map[message];
  const lower = message.toLowerCase();
  for (const [pattern, localized] of Object.entries(map)) {
    if (lower.includes(pattern.toLowerCase())) {
      return localized;
    }
  }
  return message;
}

export function useCurrentLanguage(): Language {
  const [lang, setLang] = useState<Language>("en");

  useEffect(() => {
    const sync = () => {
      const resolved = getClientLanguage();
      setLang(resolved);
      if (typeof document !== "undefined") {
        document.documentElement.lang = resolved;
      }
    };
    sync();

    const handleCustom = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail && isValidLanguage(custom.detail)) {
        setLang(custom.detail);
        if (typeof document !== "undefined") {
          document.documentElement.lang = custom.detail;
        }
      } else {
        sync();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && isValidLanguage(e.newValue)) {
        setLang(e.newValue);
        if (typeof document !== "undefined") {
          document.documentElement.lang = e.newValue;
        }
      }
    };

    window.addEventListener(LANG_CHANGE_EVENT, handleCustom);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(LANG_CHANGE_EVENT, handleCustom);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  return lang;
}

export function useTranslation() {
  const lang = useCurrentLanguage();
  const dict = getDictionary(lang);
  const locale = LOCALE_BY_LANGUAGE[lang] || "en-IN";
  const meta = LANGUAGES_META[lang];

  const t = useCallback(
    (path: string, vars?: Record<string, string | number | boolean | null | undefined>) =>
      tKey(lang, path, vars),
    [lang]
  );

  const setLanguage = useCallback((nextLang: Language) => {
    if (isValidLanguage(nextLang)) {
      setLanguageCookie(nextLang);
    }
  }, []);

  return {
    lang,
    locale,
    meta,
    dict,
    t,
    interpolate,
    pluralize,
    formatDate: (d: Date | number | string, opts?: Intl.DateTimeFormatOptions) => formatDate(lang, d, opts),
    formatTime: (d: Date | number | string, opts?: Intl.DateTimeFormatOptions) => formatTime(lang, d, opts),
    formatDateTime: (d: Date | number | string, opts?: Intl.DateTimeFormatOptions) => formatDateTime(lang, d, opts),
    formatNumber: (n: number, opts?: Intl.NumberFormatOptions) => formatNumber(lang, n, opts),
    formatCurrencyINR: (n: number) => formatCurrencyINR(lang, n),
    translateError: (msg: string | null | undefined) => translateApiError(lang, msg),
    setLanguage,
  };
}

function mapAuthSubset(a: TranslationDictionary["auth"]): Record<string, string> {
  return {
    backToHome: a.backToHome,
    doctorPortal: a.doctorPortal,
    patientCaregiver: a.patientCaregiver,
    privateByDesign: a.privateByDesign,
    welcomeBack: a.welcomeBack,
    createAccountTitle: a.createAccountTitle,
    forgotPassword: a.forgotPassword,
    verifyEmailTitle: a.verifyEmailTitle,
    newPasswordTitle: a.newPasswordTitle,
    doctorHeroTitle: a.doctorHeroTitle,
    doctorHeroSubtitle: a.doctorHeroSubtitle,
    careHeroTitle: a.careHeroTitle,
    careHeroSubtitle: a.careHeroSubtitle,
    signIn: a.signIn,
    createAccount: a.createAccount,
    continueWithGoogle: a.continueWithGoogle,
    continueWithFacebook: a.continueWithFacebook,
    or: a.or,
    newToNeurovia: a.newToNeurovia,
    alreadyRegistered: a.alreadyRegistered,
  };
}

/**
 * Backward-compatible flat lookup for Auth UI consumers.
 */
export const authTranslations: Record<Language, Record<string, string>> = {
  en: mapAuthSubset(en.auth),
  hi: mapAuthSubset(hi.auth),
  as: mapAuthSubset(as.auth),
  bn: mapAuthSubset(bn.auth),
  ta: mapAuthSubset(ta.auth),
  mr: mapAuthSubset(mr.auth),
  kha: mapAuthSubset(kha.auth),
  mni: mapAuthSubset(mni.auth),
  nag: mapAuthSubset(nag.auth),
};
