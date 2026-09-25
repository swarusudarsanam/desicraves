import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { ToastProvider } from "@/components/ToastProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const lora = Lora({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DesiCraves | Healthy & Traditional Sweets",
  description: "Authentic, guilt-free Desi sweets made with Ragi, Millets, and Dry Fruits. No refined sugar, just pure tradition.",
  icons: {
    icon: "/logo.jpg",
  },
};



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${lora.variable} antialiased`}
      >
        <ToastProvider />
        {children}
      </body>
    </html>
  );
}

