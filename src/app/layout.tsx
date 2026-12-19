import type { Metadata } from "next";
import { modoDemo } from "@/lib/demo";
import "./globals.css";

export function generateMetadata(): Metadata {
  return {
    title: "Loja online",
    description: "Informática, material escolar e de escritório, e mobiliário.",
    // A demonstração não deve aparecer nos motores de pesquisa.
    ...(modoDemo() ? { robots: { index: false, follow: false } } : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-PT">
      <body>
        {modoDemo() && (
          <p className="faixa-demo" role="note">
            Loja de demonstração: artigos, preços e encomendas fictícios. Nada é vendido nem cobrado.
          </p>
        )}
        {children}
      </body>
    </html>
  );
}
