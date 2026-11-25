import type { Metadata, Viewport } from "next";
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Neurovia" />
        <link rel="apple-touch-icon" href="/neurovia-icon-192.svg" />
        <script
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
        />
        <Script
          id="pwa-sw"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                var isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                if (isLocal) {
                  // Completely unregister any existing service worker on localhost to prevent stale webpack chunk caching
                  navigator.serviceWorker.getRegistrations().then(function(registrations) {
                    for (var i = 0; i < registrations.length; i++) {
                      registrations[i].unregister();
                    }
                  });
                  if ('caches' in window) {
                    caches.keys().then(function(names) {
                      for (var i = 0; i < names.length; i++) {
                        caches.delete(names[i]);
                      }
                    });
                  }
                } else {
                  window.addEventListener('load', function() {
                    navigator.serviceWorker.register('/sw.js').then(function(reg) {
                      reg.update();
                    }).catch(function(e) {
                      console.debug('SW reg error:', e);
                    });
                  });
                }
              }
            `,
          }}
        />
      </head>
      <body className={`${newsreader.variable} ${atkinson.variable} antialiased`}>{children}</body>
    </html>
  );
}
