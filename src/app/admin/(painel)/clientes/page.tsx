import Link from "next/link";
import { desc, ilike, or, sql } from "drizzle-orm";
import { obterDb } from "@/db";
import { clientes } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { resumoCompras } from "@/lib/clientes";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarData } from "@/lib/rotulos";

export default async function Clientes({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const q = (primeiro(parametros.q) ?? "").trim();
  const termo = `%${q.replace(/[%_]/g, "")}%`;
  const telefone = q.replace(/[\s-]/g, "");

  const lista = await obterDb()
    .select({
      id: clientes.id,
      nome: clientes.nome,
      email: clientes.email,
      telefone: clientes.telefone,
      nif: clientes.nif,
      localidade: clientes.localidade,
      ...resumoCompras,
    })
    .from(clientes)
    .where(
      q
        ? or(
            ilike(clientes.nome, termo),
            ilike(clientes.email, termo),
            ilike(clientes.nif, termo),
            ilike(clientes.localidade, termo),
            telefone ? ilike(clientes.telefone, `%${telefone.replace(/[%_]/g, "")}%`) : undefined,
          )
        : undefined,
    )
    .orderBy(desc(sql`coalesce(${resumoCompras.ultima}, ${clientes.criadoEm})`))
    .limit(200);

  return (
    <>
      <h1>Clientes</h1>
      <p className="discreto">
        Cada compra no site cria ou atualiza a ficha do cliente (pelo email); ao balcão, pelo NIF. Aqui pode corrigir a
        morada ou os contactos quando o cliente pedir, e passar a correção para as encomendas que ainda não foram enviadas.
      </p>
      <Mensagem parametros={parametros} />
      <div className="em-linha" style={{ marginBottom: 16 }}>
        <form className="em-linha" action="/admin/clientes">
          <input name="q" defaultValue={q} placeholder="Nome, email, telefone, NIF ou localidade" style={{ minWidth: 280 }} />
          <button type="submit">Procurar</button>
        </form>
        <Link href="/admin/clientes/novo" className="botao principal">
          Novo cliente
        </Link>
      </div>
      {lista.length === 0 ? <p className="discreto">{q ? "Sem resultados." : "Ainda não há clientes."}</p> : null}
      {lista.length ? (
        <table className="tabela">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Email</th>
              <th>Telefone</th>
              <th>NIF</th>
              <th>Localidade</th>
              <th className="num">Encomendas</th>
              <th>Última</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/clientes/${c.id}`}>{c.nome}</Link>
                </td>
                <td>{c.email ?? "—"}</td>
                <td>{c.telefone ?? "—"}</td>
                <td>{c.nif ?? "—"}</td>
                <td>{c.localidade ?? "—"}</td>
                <td className="num">{c.encomendas}</td>
                <td>{c.ultima ? formatarData(new Date(c.ultima)) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </>
  );
}
