import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import "./tokens.css";
import "./globals.css";
import { newsreader, atkinson } from "@/lib/fonts";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0099FF",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://neurovia-care.vercel.app"),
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
    url: "https://neurovia-care.vercel.app",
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
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const nonce = headerStore.get("x-nonce") ?? undefined;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Neurovia" />
        <link rel="apple-touch-icon" href="/neurovia-icon-192.svg" />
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
      <body className={`${newsreader.variable} ${atkinson.variable} antialiased`}>{children}</body>
    </html>
  );
}
