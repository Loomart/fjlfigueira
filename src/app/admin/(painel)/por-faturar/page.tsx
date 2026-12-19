import Link from "next/link";
import { and, asc, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { obterDb } from "@/db";
import { encomendas, linhasEncomenda } from "@/db/schema";
import { DetalheVenda } from "@/components/DetalheVenda";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { formatarData } from "@/lib/rotulos";
import { acaoMarcarFaturada } from "../encomendas/acoes";

export default async function PorFaturar({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const db = obterDb();
  const vendas = await db
    .select()
    .from(encomendas)
    .where(and(isNotNull(encomendas.pagaEm), isNull(encomendas.numeroFatura), ne(encomendas.estado, "cancelada")))
    .orderBy(asc(encomendas.pagaEm));
  const linhas = vendas.length
    ? await db
        .select()
        .from(linhasEncomenda)
        .where(
          inArray(
            linhasEncomenda.encomendaId,
            vendas.map((v) => v.id),
          ),
        )
    : [];

  return (
    <>
      <h1>Vendas por faturar</h1>
      <p className="discreto">
        Todas as vendas pagas (site e balcão) que ainda não têm fatura. Passe a fatura-recibo no programa de faturação com
        estas linhas e escreva aqui o número da fatura. A mais antiga aparece primeiro.
      </p>
      <Mensagem parametros={parametros} />
      {vendas.length === 0 ? <p>Não há vendas por faturar. Está tudo em dia.</p> : null}
      {vendas.map((v) => (
        <section key={v.id} className="caixa">
          <h2 style={{ marginTop: 0 }}>
            <Link href={`/admin/encomendas/${v.id}`}>{v.numero}</Link>{" "}
            <span className="etiqueta">{v.canal === "online" ? "Site" : "Balcão"}</span>{" "}
            <span className="discreto" style={{ fontSize: "0.9rem", fontWeight: 400 }}>
              paga em {formatarData(v.pagaEm)}
            </span>
          </h2>
          <DetalheVenda venda={v} linhas={linhas.filter((l) => l.encomendaId === v.id)} />
          <form action={acaoMarcarFaturada.bind(null, v.id, "lista")} className="em-linha" style={{ marginTop: 12 }}>
            <label htmlFor={`fatura-${v.id}`}>Número da fatura-recibo</label>
            <input id={`fatura-${v.id}`} name="numeroFatura" required placeholder="ex.: FR 2026/123" />
            <button type="submit" className="principal">
              Marcar como faturada
            </button>
          </form>
        </section>
      ))}
    </>
  );
}
