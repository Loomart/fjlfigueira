import Link from "next/link";
import { and, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos, encomendas } from "@/db/schema";
import { exigirAdministrador } from "@/lib/auth/sessao";
import styles from "./painel.module.css";

async function contar(condicao: ReturnType<typeof and>, tabela: "encomendas" | "artigos" = "encomendas") {
  const db = obterDb();
  const alvo = tabela === "encomendas" ? encomendas : artigos;
  const [linha] = await db.select({ n: sql<number>`count(*)::int` }).from(alvo).where(condicao);
  return linha.n;
}

export default async function Inicio() {
  await exigirAdministrador();
  const [porFaturar, porPreparar, orcamentos, aPagar, aEncomendar] = await Promise.all([
    contar(and(isNotNull(encomendas.pagaEm), isNull(encomendas.numeroFatura), sql`${encomendas.estado} <> 'cancelada'`)),
    contar(and(eq(encomendas.canal, "online"), eq(encomendas.estado, "paga"))),
    contar(eq(encomendas.estado, "aguarda_orcamento")),
    contar(eq(encomendas.estado, "aguarda_pagamento")),
    contar(and(lt(artigos.stock, "0"), eq(artigos.ativo, true)), "artigos"),
  ]);

  const cartoes = [
    { href: "/admin/por-faturar", n: porFaturar, texto: "Vendas por faturar no programa de faturação" },
    { href: "/admin/encomendas?estado=paga", n: porPreparar, texto: "Encomendas pagas por preparar" },
    { href: "/admin/encomendas?estado=aguarda_orcamento", n: orcamentos, texto: "Encomendas a aguardar orçamento de portes" },
    { href: "/admin/encomendas?estado=aguarda_pagamento", n: aPagar, texto: "Encomendas a aguardar pagamento" },
    { href: "/admin/artigos?filtro=encomendar", n: aEncomendar, texto: "Artigos vendidos sem stock (encomendar ao fornecedor)" },
  ];

  return (
    <>
      <h1>Início</h1>
      <div className={styles.cartoes}>
        {cartoes.map((c) => (
          <Link key={c.href} href={c.href}>
            <strong>{c.n}</strong>
            {c.texto}
          </Link>
        ))}
      </div>
      <p>
        <Link className="botao principal" href="/admin/balcao">
          Nova venda ao balcão
        </Link>
      </p>
    </>
  );
}
