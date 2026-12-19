import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { encomendas, linhasEncomenda, pagamentos } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import type { Parametros } from "@/lib/formularios";
import { pagamentosSimulados } from "@/lib/pagamentos";
import { formatarEuros } from "@/lib/precos";
import { ESTADOS_ENCOMENDA, formatarData, MODOS_ENTREGA } from "@/lib/rotulos";
import { totalEncomenda } from "@/lib/vendas";
import { pagar } from "./acoes";

export const metadata: Metadata = {
  title: "A sua encomenda · Loja online",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const MENSAGENS_ESTADO: Partial<Record<keyof typeof ESTADOS_ENCOMENDA, string>> = {
  aguarda_orcamento:
    "Recebemos a sua encomenda. Vamos calcular os portes e enviamos-lhe o valor por email, com um link para pagar.",
  paga: "Pagamento recebido. Estamos a preparar a sua encomenda.",
  pronta_levantamento: "A sua encomenda está pronta. Pode levantá-la na loja.",
  enviada: "A sua encomenda foi enviada.",
  entregue: "Encomenda entregue. Obrigado!",
  cancelada: "Esta encomenda foi cancelada.",
};

export default async function PaginaEncomenda({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Parametros;
}) {
  const { token } = await params;
  const parametros = await searchParams;
  const db = obterDb();
  const [e] = await db.select().from(encomendas).where(eq(encomendas.tokenAcesso, token)).limit(1);
  if (!e || e.canal !== "online") notFound();
  const [linhas, [pagamento]] = await Promise.all([
    db.select().from(linhasEncomenda).where(eq(linhasEncomenda.encomendaId, e.id)),
    db.select().from(pagamentos).where(eq(pagamentos.encomendaId, e.id)).orderBy(desc(pagamentos.id)).limit(1),
  ]);
  const pendente =
    e.estado === "aguarda_pagamento" && pagamento?.estado === "pendente" && (!pagamento.expiraEm || pagamento.expiraEm > new Date())
      ? pagamento
      : null;
  const simulado = pagamentosSimulados();

  return (
    <main className="contentor" style={{ maxWidth: 760 }}>
      <h1>Encomenda {e.numero}</h1>
      <p>
        <strong>{ESTADOS_ENCOMENDA[e.estado]}</strong> · feita em {formatarData(e.criadoEm)}
      </p>
      <Mensagem parametros={parametros} />
      {MENSAGENS_ESTADO[e.estado] ? <p className="mensagem">{MENSAGENS_ESTADO[e.estado]}</p> : null}
      {e.numeroSeguimento ? <p>Número de seguimento: {e.numeroSeguimento}</p> : null}
      <p className="discreto">Guarde esta página: é por aqui que acompanha a encomenda. Também enviámos o link para {e.email}.</p>

      {e.estado === "aguarda_pagamento" ? (
        <section className="caixa">
          <h2 style={{ marginTop: 0 }}>Pagar {formatarEuros(totalEncomenda(e))}</h2>
          {pendente?.metodo === "multibanco" && pendente.dados ? (
            <div className="caixa">
              <p style={{ margin: 0 }}>
                Entidade <strong>{pendente.dados.entidade}</strong> · Referência <strong>{pendente.dados.referencia}</strong> ·
                Valor <strong>{formatarEuros(pendente.valorCentimos)}</strong>
              </p>
              <p className="discreto" style={{ marginBottom: 0 }}>
                Pague no multibanco ou no homebanking até {formatarData(pendente.expiraEm)}. Confirmamos automaticamente.
              </p>
            </div>
          ) : null}
          {pendente?.metodo === "mbway" ? (
            <div className="caixa">
              <p style={{ margin: 0 }}>
                Enviámos um pedido MB WAY para o número {pendente.dados?.telefone}. Aceite-o na app até{" "}
                {formatarData(pendente.expiraEm)}.
              </p>
              <p style={{ marginBottom: 0 }}>
                <Link href={`/encomenda/${token}`}>Já aceitei, atualizar</Link>
              </p>
            </div>
          ) : null}
          {pendente && simulado ? (
            <p>
              <Link className="botao" href={`/pagamentos/simulado/${pendente.id}`}>
                Simular a confirmação deste pagamento (modo de testes)
              </Link>
            </p>
          ) : null}

          <form action={pagar.bind(null, token)} className="formulario">
            <p style={{ margin: 0 }}>{pendente ? "Ou escolha outra forma de pagamento:" : "Escolha como quer pagar:"}</p>
            <label className="linha caixa" style={{ margin: 0, borderColor: "var(--destaque)" }}>
              <input type="radio" name="metodo" value="mbway" defaultChecked required />
              <span>
                <strong>MB WAY</strong> · recebe o pedido na app e paga em segundos
                <br />
                <input
                  name="telefone"
                  type="tel"
                  defaultValue={e.telefone ?? ""}
                  placeholder="Número de telemóvel"
                  aria-label="Número de telemóvel para MB WAY"
                  style={{ marginTop: 6 }}
                />
              </span>
            </label>
            <label className="linha">
              <input type="radio" name="metodo" value="cartao" /> Cartão de crédito ou débito
            </label>
            <label className="linha">
              <input type="radio" name="metodo" value="multibanco" /> Referência Multibanco
            </label>
            <div>
              <button type="submit" className="principal">
                Pagar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="caixa">
        <table className="tabela">
          <tbody>
            {linhas.map((l) => (
              <tr key={l.id}>
                <td>
                  {l.quantidade} × {l.nome}
                </td>
                <td className="num">{formatarEuros(l.precoComIvaCentimos * l.quantidade)}</td>
              </tr>
            ))}
            <tr>
              <td>{e.modoEntrega ? MODOS_ENTREGA[e.modoEntrega] : "Entrega"}</td>
              <td className="num">
                {e.portesCentimos === null ? "por orçamentar" : e.portesCentimos === 0 ? "Grátis" : formatarEuros(e.portesCentimos)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th>Total (IVA incluído)</th>
              <th className="num">{formatarEuros(totalEncomenda(e))}</th>
            </tr>
          </tfoot>
        </table>
        {e.modoEntrega !== "levantamento" && e.morada ? (
          <p className="discreto">
            Entrega em: {e.morada}, {e.codigoPostal} {e.localidade}
          </p>
        ) : null}
      </section>
      <p>
        <Link href="/">Voltar à loja</Link>
      </p>
    </main>
  );
}
