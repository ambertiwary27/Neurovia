import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import Script from "next/script";
import "./tokens.css";
import "./globals.css";
import { ALL_FONT_VARIABLES } from "@/lib/fonts";
import { LANG_COOKIE, LANG_STORAGE_KEY, normalizeLanguage } from "@/lib/i18n/languages";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0099FF",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://www.neurovia-care.in"),
  title: {
    default: "Neurovia — Cognitive care, together",
    template: "%s | Neurovia",
  },
  description:
    "Private reminders, gentle cognitive activities and caregiver support for families everywhere.",
  keywords: [
    "cognitive care",
    "dementia support",
    "elderly reminders",
    "memory games",
    "caregiver platform",
    "telehealth neurology",
  ],
  authors: [{ name: "Neurovia Team" }],
  creator: "Neurovia",
  openGraph: {
    title: "Neurovia — Cognitive Care, Together",
    description:
      "Private reminders, gentle cognitive activities, and supportive caregiver coordination.",
    url: "https://www.neurovia-care.in",
    siteName: "Neurovia",
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Neurovia — Cognitive Care",
    description:
      "Private reminders, gentle cognitive activities, and supportive caregiver coordination.",
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/neurovia-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/neurovia-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/neurovia-icon-192.png",
    apple: "/neurovia-icon-192.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const cookieStore = await cookies();
  const nonce = headerStore.get("x-nonce") ?? undefined;
  const initialLang = normalizeLanguage(cookieStore.get(LANG_COOKIE)?.value, "en");

  return (
    <html lang={initialLang} suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Neurovia" />
        <link rel="apple-touch-icon" href="/neurovia-icon-192.png" />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('neurovia_theme') || 'system';
                var resolved = theme === 'system'
                  ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
                  : theme;
                document.documentElement.setAttribute('data-theme', resolved);
                if (resolved === 'dark') document.documentElement.classList.add('dark');
                else document.documentElement.classList.remove('dark');
                var validLangs = ['en','hi','as','bn','kha','mni','nag','ta','mr'];
                var cookieMatch = document.cookie.match(/(?:^|;\\s*)${LANG_COOKIE}=([^;]+)/);
                var lang = (cookieMatch && decodeURIComponent(cookieMatch[1])) || localStorage.getItem('${LANG_STORAGE_KEY}') || '${initialLang}';
                if (validLangs.indexOf(lang) !== -1) {
                  document.documentElement.lang = lang;
                }
              } catch (e) {}
            `,
          }}
        />
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
          nonce={nonce}
        />
        <Script
          id="pwa-sw"
          src="/sw-register.js"
          strategy="beforeInteractive"
          nonce={nonce}
        />
      </head>
      <body className={`${ALL_FONT_VARIABLES} antialiased`}>{children}</body>
    </html>
  );
}
