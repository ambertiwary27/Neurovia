"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Neurovia Global Error Boundary]", {
      name: error.name,
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "sans-serif", backgroundColor: "#faf8f5", color: "#29231d" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
          <div style={{ maxWidth: "420px", textAlign: "center" }}>
            <h1 style={{ fontSize: "24px", fontWeight: "bold", marginBottom: "12px" }}>
              Neurovia Service Interruption
            </h1>
            <p style={{ fontSize: "14px", color: "#615443", marginBottom: "24px", lineHeight: "1.5" }}>
              We encountered an unexpected condition. Please refresh or try again. All data is securely preserved.
            </p>
            <button
              onClick={() => reset()}
              style={{
                backgroundColor: "#29231d",
                color: "#faf8f5",
                padding: "12px 24px",
                borderRadius: "14px",
                border: "none",
                fontWeight: "600",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Reload Care Space
            </button>
            {error.digest && (
              <p style={{ marginTop: "16px", fontSize: "11px", color: "#8a7a68", fontFamily: "monospace" }}>
                Error Reference: {error.digest}
              </p>
            )}
          </div>
        </div>
      </body>
    </html>
  );
}
