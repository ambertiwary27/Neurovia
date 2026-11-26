import {
  Newsreader,
  Atkinson_Hyperlegible_Next,
  Noto_Sans_Devanagari,
  Noto_Sans_Bengali,
  Noto_Sans_Tamil,
  Noto_Sans_Meetei_Mayek,
  Noto_Serif_Devanagari,
  Noto_Serif_Bengali,
  Noto_Serif_Tamil,
} from "next/font/google";

export const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-newsreader-family",
  display: "swap",
});

export const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-atkinson-family",
  display: "swap",
});

export const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
});

export const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
});

export const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-tamil",
  display: "swap",
});

export const notoSansMeeteiMayek = Noto_Sans_Meetei_Mayek({
  subsets: ["meetei-mayek", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-meetei-mayek",
  display: "swap",
});

export const notoSerifDevanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-serif-devanagari",
  display: "swap",
});

export const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-serif-bengali",
  display: "swap",
});

export const notoSerifTamil = Noto_Serif_Tamil({
  subsets: ["tamil", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-serif-tamil",
  display: "swap",
});

export const ALL_FONT_VARIABLES = [
  newsreader.variable,
  atkinson.variable,
  notoSansDevanagari.variable,
  notoSansBengali.variable,
  notoSansTamil.variable,
  notoSansMeeteiMayek.variable,
  notoSerifDevanagari.variable,
  notoSerifBengali.variable,
  notoSerifTamil.variable,
].join(" ");
