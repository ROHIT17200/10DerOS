import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "10DerOS — Pump Tender Requirement Extraction",
  description:
    "Upload a multi-file tender pack and get structured pump selection parameters, commercial conditions, and cross-document discrepancy alerts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
