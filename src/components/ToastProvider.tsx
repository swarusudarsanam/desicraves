"use client";

import { Toaster } from "react-hot-toast";

export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={12}
      toastOptions={{
        duration: 4000,
        style: {
          borderRadius: "16px",
          background: "#fffaf7",
          color: "#4a2c2a",
          border: "1px solid #f0e4db",
          boxShadow: "0 16px 40px rgba(74, 44, 42, 0.12)",
          padding: "12px 14px",
          fontSize: "0.9rem",
          fontWeight: 700,
          letterSpacing: "0.01em",
          fontFamily: "var(--font-sans), sans-serif",
        },
        success: {
          style: {
            background: "#eef6ee",
            border: "1px solid #cfe7d0",
            color: "#31532d",
          },
          iconTheme: {
            primary: "#31532d",
            secondary: "#eef6ee",
          },
        },
        error: {
          style: {
            background: "#fff3f0",
            border: "1px solid #f4d0c8",
            color: "#8e3d30",
          },
          iconTheme: {
            primary: "#8e3d30",
            secondary: "#fff3f0",
          },
        },
      }}
    />
  );
}
