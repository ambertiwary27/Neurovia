import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://neurovia-care.vercel.app"),
  title: {
    default: "Neurovia — Cognitive care, together",
    template: "%s | Neurovia",
  },
  description:
    "Private reminders, gentle cognitive activities and caregiver support for families across India.",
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
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <meta name="theme-color" content="#153f45" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Neurovia" />
        <link rel="apple-touch-icon" href="/neurovia-icon-192.svg" />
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..800&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
        <style dangerouslySetInnerHTML={{__html: `
          :root{font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#173b3b;background:#f4faf8}*{box-sizing:border-box}html,body{margin:0;min-height:100%;overflow-x:hidden}button,input,textarea,select{font:inherit}button{cursor:pointer}.app-shell{min-height:100vh;background:#f4faf8}.topbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px clamp(16px,4vw,56px);background:#fff;border-bottom:1px solid #dbeae5;position:sticky;top:0;z-index:20}.top-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.main-wrap{width:min(1180px,calc(100% - 32px));margin:auto;padding:38px 0 70px}.welcome{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;margin-bottom:28px}.welcome h1{font:700 clamp(30px,5vw,52px)/1.08 Georgia,serif;margin:8px 0}.welcome p{color:#66807d}.date-card,.cognitive-banner,.reminder-panel,.activity-card,.memory-card,.upload-card,.assistant-panel,.privacy-panel{background:#fff;border:1px solid #dbeae5;border-radius:22px;padding:20px;box-shadow:0 8px 24px rgba(23,59,59,.06)}.date-card{display:flex;gap:10px;align-items:center}.cognitive-banner{background:#123f45;color:#fff}.activity-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px}.activity-card{min-height:210px}.primary{border:0;border-radius:14px;background:#198f83;color:#fff;padding:14px 20px;font-weight:800;min-height:50px}.icon-text,.avatar,.language{border:1px solid #dbeae5;background:#fff;border-radius:14px;padding:10px 14px}.reminder-tabs,.tool-tabs{display:grid;gap:8px}.reminder-tabs{grid-template-columns:repeat(2,1fr)}.tool-tabs{grid-template-columns:repeat(5,1fr);background:#edf5f2;padding:7px;border-radius:16px}.tool-tabs button{border:0;background:transparent;border-radius:12px;padding:12px;min-height:54px}.tool-tabs button.active{background:#fff;color:#14796f}.tool-panel{display:grid;grid-template-columns:minmax(280px,.8fr) 1.2fr;gap:18px;margin-top:18px}.auth-page{min-height:100vh;display:grid;grid-template-columns:1fr 1fr;background:#f4faf8}.auth-story{padding:7vh clamp(24px,7vw,100px);background:#0e4547;color:#fff;display:flex;flex-direction:column;justify-content:space-between}.auth-story h1{font:500 clamp(42px,6vw,72px)/1.02 Georgia,serif}.auth-panel{display:grid;place-items:center;padding:28px}.auth-box{width:min(100%,540px);background:#fff;border:1px solid #dbeae5;border-radius:28px;padding:clamp(24px,5vw,48px);box-shadow:0 12px 36px rgba(23,59,59,.08)}.auth-field{display:block;margin:18px 0;font-weight:700}.auth-field>div{display:flex;align-items:center;gap:10px;border:1px solid #cbded8;border-radius:14px;padding:0 14px;margin-top:8px}.auth-field input{width:100%;border:0;outline:0;padding:16px 4px;background:transparent}.auth-submit{width:100%;margin-top:10px}.loading{min-height:100vh;display:grid;place-items:center;align-content:center;gap:14px;text-align:center}.game-dialog,.toolkit-dialog{max-width:calc(100vw - 32px)}@media(max-width:760px){.topbar{align-items:flex-start}.welcome{display:block}.date-card{margin-top:18px}.main-wrap{width:min(100% - 20px,620px);padding-top:24px}.tool-panel{grid-template-columns:1fr}.tool-tabs{grid-template-columns:repeat(3,1fr)}.auth-page{display:block}.auth-story{min-height:190px;padding:26px 22px}.auth-story h1,.auth-story p,.auth-story small{display:none}.auth-panel{padding:12px}.auth-box{border-radius:22px;padding:24px 18px}.top-actions .secure{display:none}}
        `}} />
        <style dangerouslySetInnerHTML={{__html: `
          :root{font-family:"DM Sans","Noto Sans Devanagari","Noto Sans Bengali",system-ui,sans-serif;color:#111827;background:#f4f0e8}.app-shell,.landing{background:radial-gradient(circle at 84% 8%,rgba(105,91,246,.12),transparent 25%),#f4f0e8}.topbar{background:rgba(250,248,243,.94);border-color:#ddd8ce}.main-wrap{width:min(1240px,calc(100% - 32px))}.welcome h1,.auth-story h1{font-family:"Instrument Serif","Noto Serif Devanagari","Noto Serif Bengali",Georgia,serif;color:#101827}.date-card,.cognitive-banner,.reminder-panel,.activity-card,.memory-card,.upload-card,.assistant-panel,.privacy-panel,.auth-box{border-color:#ddd8ce;box-shadow:0 14px 40px rgba(28,24,48,.07)}.cognitive-banner,.brand-mark{background:linear-gradient(145deg,#101522,#22203d)}.secure,.menu-button,.date-card>svg{color:#6558f5}.primary{background:#111827}.primary:hover{background:#5c52e8}button:focus-visible,a:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid rgba(94,82,232,.35);outline-offset:3px}
        `}} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
