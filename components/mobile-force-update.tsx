"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowUpCircle, ExternalLink } from "lucide-react";
import { checkAppVersion, MobileVersionCheckResult } from "@/lib/mobile/version";
import { isNativeApp } from "@/lib/mobile/nativeBridge";
import { useTranslation } from "@/lib/i18n";

export function MobileForceUpdateDialog() {
  const [versionState, setVersionState] = useState<MobileVersionCheckResult | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const { dict } = useTranslation();

  useEffect(() => {
    let mounted = true;
    // Check version on startup if running in native app wrapper or if testing flag is set
    checkAppVersion().then((result) => {
      if (mounted && (result.forceUpdate || (result.updateRequired && isNativeApp()))) {
        setVersionState(result);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (!versionState || dismissed) return null;

  const isForced = versionState.forceUpdate;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="update-dialog-title"
      aria-describedby="update-dialog-desc"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        background: "rgba(10, 24, 25, 0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "20px",
          maxWidth: "420px",
          width: "100%",
          padding: "28px 24px",
          boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
          textAlign: "center",
          color: "#0f172a",
        }}
      >
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "50%",
            background: isForced ? "#fee2e2" : "#e0f2fe",
            color: isForced ? "#dc2626" : "#0284c7",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px auto",
          }}
        >
          {isForced ? (
            <AlertTriangle className="w-7 h-7" aria-hidden="true" />
          ) : (
            <ArrowUpCircle className="w-7 h-7" aria-hidden="true" />
          )}
        </div>

        <h2
          id="update-dialog-title"
          style={{
            fontSize: "20px",
            fontWeight: 700,
            marginBottom: "8px",
            color: "#0f172a",
          }}
        >
          {isForced ? dict.mobileUpdate.criticalTitle : dict.mobileUpdate.recommendedTitle}
        </h2>

        <p
          id="update-dialog-desc"
          style={{
            fontSize: "14px",
            lineHeight: "1.5",
            color: "#64748b",
            marginBottom: "24px",
          }}
        >
          {isForced ? dict.mobileUpdate.criticalDesc : dict.mobileUpdate.recommendedDesc}
          {versionState.message ? ` (${versionState.message})` : ""}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <a
            href={versionState.storeUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "14px 20px",
              background: "#0d9488",
              color: "#ffffff",
              borderRadius: "12px",
              fontWeight: 600,
              fontSize: "15px",
              textDecoration: "none",
            }}
          >
            <span>{dict.mobileUpdate.updateNow}</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>

          {!isForced && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              style={{
                padding: "10px",
                background: "transparent",
                border: "none",
                color: "#64748b",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              {dict.mobileUpdate.later}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
