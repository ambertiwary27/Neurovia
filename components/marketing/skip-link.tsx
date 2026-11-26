"use client";

import React from "react";
import { useCurrentLanguage } from "@/lib/i18n";
import { getMarketingContent } from "@/content/marketing";

export function SkipToMainLink() {
  const lang = useCurrentLanguage();
  const content = getMarketingContent(lang);
  return (
    <a href="#main-content" className="skip-link">
      {content.nav.skipLink}
    </a>
  );
}
