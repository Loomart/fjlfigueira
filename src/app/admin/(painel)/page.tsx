import Link from "next/link";
import { and, eq, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos, encomendas } from "@/db/schema";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Mensagem } from "@/components/Mensagem";
import { temAcesso } from "@/lib/auth/perfis";
import { exigirSessao } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import styles from "./painel.module.css";

async function contar(condicao: ReturnType<typeof and>, tabela: "encomendas" | "artigos" = "encomendas") {
  const db = obterDb();
  const alvo = tabela === "encomendas" ? encomendas : artigos;
  const [linha] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(alvo)
    .where(condicao);
  return linha.n;
}

export default async function Inicio({ searchParams }: { searchParams: Parametros }) {
  const admin = await exigirSessao();
  const catalogo = temAcesso(admin.perfil, "catalogo");
  const [porFaturar, porPreparar, orcamentos, aPagar, aEncomendar] = await Promise.all([
    contar(
      and(isNotNull(encomendas.pagaEm), isNull(encomendas.numeroFatura), sql`${encomendas.estado} <> 'cancelada'`),
    ),
    contar(and(eq(encomendas.canal, "online"), eq(encomendas.estado, "paga"))),
    contar(eq(encomendas.estado, "aguarda_orcamento")),
    contar(eq(encomendas.estado, "aguarda_pagamento")),
    contar(and(lt(artigos.stock, "0"), eq(artigos.ativo, true)), "artigos"),
  ]);

  const todos: { href: string; n: number; titulo: string; texto: string; icone: NomeIcone; urgente?: boolean }[] = [
    {
      href: "/admin/por-faturar",
      n: porFaturar,
      titulo: "Por faturar",
      texto: "Vendas pagas sem fatura-recibo",
      icone: "recibo",
      urgente: true,
    },
    {
      href: "/admin/encomendas?estado=paga",
      n: porPreparar,
      titulo: "Por preparar",
      texto: "Encomendas pagas do site",
      icone: "caixa",
      urgente: true,
    },
    {
      href: "/admin/encomendas?estado=aguarda_orcamento",
      n: orcamentos,
      titulo: "Orçamentos de portes",
      texto: "Encomendas à espera de orçamento",
      icone: "camiao",
      urgente: true,
    },
    {
      href: "/admin/encomendas?estado=aguarda_pagamento",
      n: aPagar,
      titulo: "A aguardar pagamento",
      texto: "Encomendas ainda não pagas",
      icone: "relogio",
    },
    {
      href: "/admin/artigos?filtro=encomendar",
      n: aEncomendar,
      titulo: "Encomendar ao fornecedor",
      texto: "Artigos vendidos sem stock",
      icone: "alerta",
      urgente: true,
    },
  ];
  // O cartão dos artigos a encomendar leva à lista de artigos, que o vendedor não pode abrir.
  const cartoes = todos.filter((c) => catalogo || !c.href.startsWith("/admin/artigos"));
  const pendentes = cartoes.filter((c) => c.urgente && c.n > 0).length;

  return (
    <>
      <header className={styles.cabecalho}>
        <div>
          <h1>Início</h1>
          <p className="discreto">
            {pendentes === 0
              ? "Está tudo em dia."
              : `Há ${pendentes} ${pendentes === 1 ? "assunto" : "assuntos"} a precisar de atenção.`}
          </p>
        </div>
        <div className="em-linha">
          {catalogo && (
            <Link className="botao" href="/admin/artigos/novo">
              Novo artigo
            </Link>
          )}
          <Link className="botao principal" href="/admin/balcao" data-guia="nova-venda">
            <Icone nome="caixaRegistadora" tamanho={18} /> Nova venda ao balcão
          </Link>
        </div>
      </header>
      <Mensagem parametros={await searchParams} />
      <div className={styles.cartoes} data-guia="resumo">
        {cartoes.map((c) => (
          <Link key={c.href} href={c.href} className={c.urgente && c.n > 0 ? styles.cartaoAtencao : undefined}>
            <span className={styles.cartaoTopo}>
              <span className={styles.cartaoIcone}>
                <Icone nome={c.icone} tamanho={18} />
              </span>
              {c.titulo}
            </span>
            <strong>{c.n}</strong>
            <span className={styles.cartaoTexto}>{c.texto}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
