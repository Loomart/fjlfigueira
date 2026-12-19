import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administração · Loja online",
  robots: { index: false, follow: false },
};

export default function LayoutAdministracao({ children }: { children: React.ReactNode }) {
  return children;
}
