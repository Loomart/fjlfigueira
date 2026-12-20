"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "@/components/Icone";
import { podeVerCaminho, type Perfil } from "@/lib/auth/perfis";
import styles from "./painel.module.css";

const GRUPOS: { titulo: string; ligacoes: [string, string, NomeIcone][] }[] = [
  {
    titulo: "Vendas",
    ligacoes: [
      ["/admin", "Início", "grelha"],
      ["/admin/balcao", "Balcão", "caixaRegistadora"],
      ["/admin/por-faturar", "Por faturar", "recibo"],
      ["/admin/encomendas", "Encomendas", "caixa"],
      ["/admin/clientes", "Clientes", "utilizador"],
    ],
  },
  {
    titulo: "Catálogo",
    ligacoes: [
      ["/admin/artigos", "Artigos e stock", "etiqueta"],
      ["/admin/categorias", "Categorias", "camadas"],
      ["/admin/portes", "Portes", "camiao"],
    ],
  },
  {
    titulo: "Sistema",
    ligacoes: [
      ["/admin/utilizadores", "Utilizadores", "pessoas"],
      ["/admin/registo", "Registo", "lista"],
    ],
  },
];

/** Menu lateral do painel, com a página atual assinalada. Só mostra o que o perfil pode abrir. */
export function MenuPainel({ perfil }: { perfil: Perfil }) {
  const caminho = usePathname();
  const ativo = (href: string) => (href === "/admin" ? caminho === "/admin" : caminho.startsWith(href));
  return (
    <>
      {GRUPOS.map((g) => ({ ...g, ligacoes: g.ligacoes.filter(([href]) => podeVerCaminho(perfil, href)) }))
        .filter((g) => g.ligacoes.length > 0)
        .map((g) => (
        <div key={g.titulo} className={styles.grupo}>
          <p className={styles.grupoTitulo}>{g.titulo}</p>
          <ul>
            {g.ligacoes.map(([href, texto, icone]) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={ativo(href) ? "page" : undefined}
                  data-guia={`menu-${href.split("/")[2] ?? "inicio"}`}
                >
                  <Icone nome={icone} tamanho={18} />
                  {texto}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
