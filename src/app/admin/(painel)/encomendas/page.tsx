import Link from "next/link";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { obterDb } from "@/db";
import { encomendas } from "@/db/schema";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros } from "@/lib/precos";
import { ESTADOS_ENCOMENDA, formatarData } from "@/lib/rotulos";
import { totalEncomenda } from "@/lib/vendas";

export default async function Encomendas({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const estado = primeiro(parametros.estado) ?? "";
  const canal = primeiro(parametros.canal) ?? "";
  const q = (primeiro(parametros.q) ?? "").trim();

  const condicoes: SQL[] = [];
  if (estado in ESTADOS_ENCOMENDA) condicoes.push(eq(encomendas.estado, estado as keyof typeof ESTADOS_ENCOMENDA));
  if (canal === "online" || canal === "balcao") condicoes.push(eq(encomendas.canal, canal));
  if (q) {
    const termo = `%${q.replace(/[%_]/g, "")}%`;
    condicoes.push(or(ilike(encomendas.numero, termo), ilike(encomendas.nome, termo), ilike(encomendas.email, termo), ilike(encomendas.nif, termo))!);
  }
  const lista = await obterDb()
    .select()
    .from(encomendas)
    .where(condicoes.length ? and(...condicoes) : undefined)
    .orderBy(desc(encomendas.criadoEm))
    .limit(200);

  return (
    <>
      <h1>Encomendas e vendas</h1>
      <form className="em-linha" action="/admin/encomendas" style={{ marginBottom: 16 }}>
        <input name="q" defaultValue={q} placeholder="Número, nome, email ou NIF" />
        <select name="estado" defaultValue={estado}>
          <option value="">Todos os estados</option>
          {Object.entries(ESTADOS_ENCOMENDA).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <select name="canal" defaultValue={canal}>
          <option value="">Site e balcão</option>
          <option value="online">Só site</option>
          <option value="balcao">Só balcão</option>
        </select>
        <button type="submit">Filtrar</button>
      </form>
      {lista.length === 0 ? <p className="discreto">Sem resultados.</p> : null}
      <table className="tabela">
        <thead>
          <tr>
            <th>Número</th>
            <th>Data</th>
            <th>Cliente</th>
            <th>Estado</th>
            <th>Fatura</th>
            <th className="num">Total</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((e) => (
            <tr key={e.id}>
              <td>
                <Link href={`/admin/encomendas/${e.id}`}>{e.numero}</Link>
              </td>
              <td>{formatarData(e.criadoEm)}</td>
              <td>{e.nome || <span className="discreto">Balcão</span>}</td>
              <td>{ESTADOS_ENCOMENDA[e.estado]}</td>
              <td>
                {e.numeroFatura ?? (e.pagaEm && e.estado !== "cancelada" ? <span className="etiqueta aviso">Por faturar</span> : "—")}
              </td>
              <td className="num">{formatarEuros(totalEncomenda(e))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
