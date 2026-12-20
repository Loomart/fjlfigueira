import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { modoDemo } from "@/lib/demo";
import { EMPRESA } from "@/lib/empresa";
import { MemoriaScroll } from "@/components/MemoriaScroll";
import "./globals.css";

const letra = Inter({ subsets: ["latin"], display: "swap", variable: "--letra" });

export function generateMetadata(): Metadata {
  return {
    title: { default: `${EMPRESA.marca} · Informática, escritório e mobiliário`, template: `%s · ${EMPRESA.marca}` },
    description: "Informática, material escolar e de escritório, e mobiliário.",
    // A demonstração não deve aparecer nos motores de pesquisa.
    ...(modoDemo() ? { robots: { index: false, follow: false } } : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT" className={letra.variable}>
      <body className={modoDemo() ? "com-faixa-demo" : undefined}>
        {modoDemo() && (
          <p className="faixa-demo" role="note">
            Loja de demonstração: artigos, preços e encomendas fictícios. Nada é vendido nem cobrado.
          </p>
        )}
        {children}
        <MemoriaScroll />
      </body>
    </html>
  );
}
