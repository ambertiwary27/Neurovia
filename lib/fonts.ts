import {
  Newsreader,
  Atkinson_Hyperlegible_Next,
  Noto_Sans_Devanagari,
  Noto_Sans_Bengali,
  Noto_Serif_Devanagari,
  Noto_Serif_Bengali,
} from "next/font/google";

export const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-newsreader-family",
});

export const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-atkinson-family",
});

export const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-noto-sans-devanagari",
});

export const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-noto-sans-bengali",
});

export const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-noto-serif-devanagari",
});

export const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali"],
  weight: ["500", "700"],
  display: "swap",
  variable: "--font-noto-serif-bengali",
});
