import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { clientes, encomendas } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { porEnviar } from "@/lib/clientes";
import type { Parametros } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { ESTADOS_ENCOMENDA, formatarData, MODOS_ENTREGA } from "@/lib/rotulos";
import { totalEncomenda } from "@/lib/vendas";
import { acaoApagarCliente, acaoGuardarCliente } from "../acoes";
import { CamposCliente } from "../CamposCliente";

export default async function FichaCliente({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Parametros;
}) {
  await exigirAdministrador();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const db = obterDb();
  const [c] = await db.select().from(clientes).where(eq(clientes.id, id));
  if (!c) notFound();
  const lista = await db.select().from(encomendas).where(eq(encomendas.clienteId, id)).orderBy(desc(encomendas.criadoEm));
  const porEnviarOnline = lista.filter((e) => e.canal === "online" && porEnviar(e.estado));

  return (
    <>
      <p>
        <Link href="/admin/clientes">← Clientes</Link>
      </p>
      <h1>{c.nome}</h1>
      <p className="discreto">
        Ficha criada em {formatarData(c.criadoEm)}
        {c.atualizadoEm.getTime() !== c.criadoEm.getTime() ? ` · alterada em ${formatarData(c.atualizadoEm)}` : ""}
      </p>
      <Mensagem parametros={await searchParams} />

      <section className="caixa">
        <h2>Dados do cliente</h2>
        <form action={acaoGuardarCliente.bind(null, id)} className="formulario">
          <CamposCliente valores={c} />
          <label>
            Notas internas (o cliente não as vê)
            <textarea name="notas" rows={3} defaultValue={c.notas ?? ""} />
          </label>
          {porEnviarOnline.length ? (
            <label className="linha">
              <input type="checkbox" name="aplicarEncomendas" defaultChecked /> Corrigir também{" "}
              {porEnviarOnline.length === 1 ? "a encomenda" : `as ${porEnviarOnline.length} encomendas`} ainda por enviar (
              {porEnviarOnline.map((e) => e.numero).join(", ")})
            </label>
          ) : null}
          <div>
            <button type="submit" className="principal">
              Guardar
            </button>
          </div>
        </form>
      </section>

      <section className="caixa">
        <h2>Encomendas e vendas</h2>
        {lista.length === 0 ? (
          <p className="discreto">Ainda sem compras ligadas a esta ficha.</p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Número</th>
                <th>Data</th>
                <th>Estado</th>
                <th>Entrega</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link href={`/admin/encomendas/${e.id}`}>{e.numero}</Link>{" "}
                    <span className="etiqueta">{e.canal === "online" ? "Site" : "Balcão"}</span>
                  </td>
                  <td>{formatarData(e.criadoEm)}</td>
                  <td>{ESTADOS_ENCOMENDA[e.estado]}</td>
                  <td>
                    {e.modoEntrega ? MODOS_ENTREGA[e.modoEntrega] : "—"}
                    {e.morada && e.modoEntrega !== "levantamento" ? (
                      <span className="discreto">
                        {" "}
                        · {[e.morada, e.codigoPostal, e.localidade].filter(Boolean).join(", ")}
                      </span>
                    ) : null}
                  </td>
                  <td className="num">{formatarEuros(totalEncomenda(e))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="caixa">
        <h2>Apagar ficha</h2>
        <p className="discreto">
          Por exemplo, se o cliente pedir para apagarmos os dados dele. As encomendas e vendas não são apagadas (são
          precisas para a faturação), só deixam de estar ligadas a esta ficha.
        </p>
        <form action={acaoApagarCliente.bind(null, id)} className="em-linha">
          <label className="linha">
            <input type="checkbox" name="confirmo" required /> Confirmo que quero apagar esta ficha
          </label>
          <button type="submit" className="perigo">
            Apagar ficha
          </button>
        </form>
      </section>
    </>
  );
}
