import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Loja online",
  description: "Informática, material escolar e de escritório, e mobiliário.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
