import { asc, sql } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos, categorias } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { apagarCategoria, criarCategoria, guardarCategoria } from "./acoes";

export default async function Categorias({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const lista = await obterDb()
    .select({
      id: categorias.id,
      nome: categorias.nome,
      paiId: categorias.paiId,
      ordem: categorias.ordem,
      orcamento: categorias.exigeOrcamentoPortes,
      artigos: sql<number>`(select count(*)::int from ${artigos} where ${artigos.categoriaId} = ${categorias.id})`,
    })
    .from(categorias)
    .orderBy(asc(categorias.ordem), asc(categorias.nome));
  const principais = lista.filter((c) => c.paiId === null);
  const ordenadas = principais.flatMap((p) => [p, ...lista.filter((c) => c.paiId === p.id)]);

  return (
    <>
      <h1>Categorias</h1>
      <p className="discreto">
        A ordem define a posição no menu do site. Marque “orçamento de portes” nas categorias de artigos grandes (ex.:
        mobiliário): nessas encomendas o cliente só paga depois de receber o valor dos portes por email. Uma subcategoria
        herda esta opção da categoria principal.
      </p>
      <Mensagem parametros={parametros} />
      <table className="tabela">
        <thead>
          <tr>
            <th>Nome</th>
            <th className="num">Artigos</th>
            <th>Ordem e opções</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((c) => (
            <tr key={c.id}>
              <td style={{ paddingLeft: c.paiId ? 28 : 6 }}>{c.paiId ? "↳ " : ""}{c.nome}</td>
              <td className="num">{c.artigos}</td>
              <td>
                <form action={guardarCategoria.bind(null, c.id)} className="em-linha">
                  <input name="nome" defaultValue={c.nome} aria-label="Nome" required />
                  <input name="ordem" defaultValue={c.ordem} aria-label="Ordem" style={{ width: 60 }} inputMode="numeric" />
                  <label className="em-linha">
                    <input type="checkbox" name="orcamento" defaultChecked={c.orcamento} /> orçamento de portes
                  </label>
                  <button type="submit">Guardar</button>
                </form>
              </td>
              <td>
                {c.artigos === 0 && !lista.some((f) => f.paiId === c.id) ? (
                  <form action={apagarCategoria.bind(null, c.id)}>
                    <button type="submit" className="perigo">
                      Apagar
                    </button>
                  </form>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <section className="caixa" style={{ marginTop: 24 }}>
        <h2>Nova categoria</h2>
        <form action={criarCategoria} className="em-linha">
          <input name="nome" placeholder="Nome" required />
          <select name="paiId" defaultValue="">
            <option value="">Categoria principal</option>
            {principais.map((p) => (
              <option key={p.id} value={p.id}>
                Dentro de {p.nome}
              </option>
            ))}
          </select>
          <button type="submit" className="principal">
            Criar
          </button>
        </form>
      </section>
    </>
  );
}
