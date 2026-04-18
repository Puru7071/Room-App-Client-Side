"use client";

import type { CSSProperties } from "react";
import { Toaster } from "react-hot-toast";

const toastBaseStyle: CSSProperties = {
  borderRadius: 16,
  padding: "14px 18px",
  fontSize: 14,
  fontWeight: 600,
  letterSpacing: "-0.01em",
  maxWidth: 420,
  boxShadow:
    "0 22px 50px -16px rgba(15, 23, 42, 0.18), 0 0 0 1px color-mix(in srgb, var(--border) 70%, transparent)",
  backdropFilter: "blur(14px)",
  WebkitBackdropFilter: "blur(14px)",
  background: "color-mix(in srgb, var(--card) 92%, transparent)",
  color: "var(--foreground)",
  border: "1px solid var(--border)",
};

export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      gutter={14}
      containerStyle={{ top: 20 }}
      toastOptions={{
        duration: 3600,
        style: toastBaseStyle,
        success: {
          duration: 3000,
          style: {
            ...toastBaseStyle,
            background:
              "linear-gradient(135deg, color-mix(in srgb, #10b981 12%, var(--card)), var(--card))",
            border: "1px solid color-mix(in srgb, #10b981 28%, var(--border))",
            boxShadow:
              "0 22px 50px -16px rgba(5, 150, 105, 0.16), 0 0 0 1px color-mix(in srgb, #10b981 14%, transparent)",
            color: "#065f46",
          },
          iconTheme: {
            primary: "#059669",
            secondary: "#ffffff",
          },
        },
        error: {
          duration: 4200,
          style: {
            ...toastBaseStyle,
            background:
              "linear-gradient(135deg, color-mix(in srgb, #ef4444 10%, var(--card)), var(--card))",
            border: "1px solid color-mix(in srgb, #ef4444 26%, var(--border))",
            boxShadow:
              "0 22px 50px -16px rgba(220, 38, 38, 0.14), 0 0 0 1px color-mix(in srgb, #ef4444 12%, transparent)",
            color: "#991b1b",
          },
          iconTheme: {
            primary: "#dc2626",
            secondary: "#ffffff",
          },
        },
      }}
    />
  );
}
