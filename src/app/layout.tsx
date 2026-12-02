import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Modul 7 UC 6 — Penghapusan Data Master Label (SOA)",
  description:
    "Implementasi Server-Side & Client-Side Use Case 6: Penghapusan Data Master Kategori/Label dengan Arsitektur 4-Layer SOA.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
