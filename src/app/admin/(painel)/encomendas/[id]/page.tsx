import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { encomendas, linhasEncomenda, pagamentos } from "@/db/schema";
import { DetalheVenda } from "@/components/DetalheVenda";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { ESTADOS_ENCOMENDA, formatarData, METODOS_PAGAMENTO } from "@/lib/rotulos";
import {
  acaoCancelar,
  acaoDefinirPortes,
  acaoGuardarNotas,
  acaoMarcarFaturada,
  acaoMudarEstado,
} from "../acoes";

export default async function Encomenda({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Parametros;
}) {
  await exigirAdministrador();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const parametros = await searchParams;
  const db = obterDb();
  const [e] = await db.select().from(encomendas).where(eq(encomendas.id, id));
  if (!e) notFound();
  const [linhas, listaPagamentos] = await Promise.all([
    db.select().from(linhasEncomenda).where(eq(linhasEncomenda.encomendaId, id)),
    db.select().from(pagamentos).where(eq(pagamentos.encomendaId, id)).orderBy(desc(pagamentos.id)),
  ]);
  const paga = e.pagaEm !== null && e.estado !== "cancelada";

  return (
    <>
      <p>
        <Link href="/admin/encomendas">← Encomendas</Link>
      </p>
      <h1>
        {e.numero} <span className="etiqueta">{e.canal === "online" ? "Site" : "Balcão"}</span>
      </h1>
      <p>
        <strong>{ESTADOS_ENCOMENDA[e.estado]}</strong> · criada em {formatarData(e.criadoEm)}
        {e.pagaEm ? ` · paga em ${formatarData(e.pagaEm)}` : ""}
        {e.numeroFatura ? ` · fatura ${e.numeroFatura}` : ""}
      </p>
      <Mensagem parametros={parametros} />

      <section className="caixa">
        <DetalheVenda venda={e} linhas={linhas} />
        {e.email || e.telefone ? (
          <p className="discreto">
            Contacto: {[e.email, e.telefone].filter(Boolean).join(" · ")}
          </p>
        ) : null}
        {e.notasCliente ? <p>Notas do cliente: {e.notasCliente}</p> : null}
        {e.numeroSeguimento ? <p>Seguimento: {e.numeroSeguimento}</p> : null}
      </section>

      {e.estado === "aguarda_orcamento" ? (
        <section className="caixa">
          <h2>Orçamento de portes</h2>
          <p className="discreto">O cliente recebe um email com o valor e um link para pagar.</p>
          <form action={acaoDefinirPortes.bind(null, id)} className="em-linha">
            <label htmlFor="portes">Portes com IVA (€)</label>
            <input id="portes" name="portes" inputMode="decimal" required style={{ width: 120 }} />
            <button type="submit" className="principal">
              Enviar ao cliente
            </button>
          </form>
        </section>
      ) : null}

      {paga && !e.numeroFatura ? (
        <section className="caixa">
          <h2>Fatura</h2>
          <form action={acaoMarcarFaturada.bind(null, id, "detalhe")} className="em-linha">
            <label htmlFor="numeroFatura">Número da fatura-recibo</label>
            <input id="numeroFatura" name="numeroFatura" required />
            <button type="submit" className="principal">
              Marcar como faturada
            </button>
          </form>
        </section>
      ) : null}

      {paga && e.canal === "online" && e.estado !== "entregue" ? (
        <section className="caixa">
          <h2>Andamento</h2>
          <div className="em-linha">
            {e.modoEntrega === "levantamento" && e.estado === "paga" ? (
              <form action={acaoMudarEstado.bind(null, id, "pronta_levantamento")}>
                <button type="submit" className="principal">
                  Pronta para levantar (avisa o cliente)
                </button>
              </form>
            ) : null}
            {e.modoEntrega !== "levantamento" && e.estado === "paga" ? (
              <form action={acaoMudarEstado.bind(null, id, "enviada")} className="em-linha">
                <input name="seguimento" placeholder="Nº de seguimento (opcional)" />
                <button type="submit" className="principal">
                  Marcar como enviada (avisa o cliente)
                </button>
              </form>
            ) : null}
            <form action={acaoMudarEstado.bind(null, id, "entregue")}>
              <button type="submit">Marcar como entregue</button>
            </form>
          </div>
        </section>
      ) : null}

      <section className="caixa">
        <h2>Notas internas</h2>
        <form action={acaoGuardarNotas.bind(null, id)} className="formulario">
          <textarea name="notas" rows={3} defaultValue={e.notasInternas ?? ""} />
          <div>
            <button type="submit">Guardar notas</button>
          </div>
        </form>
      </section>

      {listaPagamentos.length ? (
        <section className="caixa">
          <h2>Pagamentos</h2>
          <table className="tabela">
            <tbody>
              {listaPagamentos.map((p) => (
                <tr key={p.id}>
                  <td>{formatarData(p.criadoEm)}</td>
                  <td>{METODOS_PAGAMENTO[p.metodo]}</td>
                  <td>{p.estado}</td>
                  <td className="num">{formatarEuros(p.valorCentimos)}</td>
                  <td className="discreto">{p.referenciaExterna}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {e.estado !== "cancelada" && !e.numeroFatura ? (
        <form action={acaoCancelar.bind(null, id)}>
          <button type="submit" className="perigo">
            Cancelar {e.canal === "online" ? "encomenda" : "venda"}
            {paga ? " (repõe o stock; o reembolso faz-se à parte)" : ""}
          </button>
        </form>
      ) : null}
    </>
  );
}
