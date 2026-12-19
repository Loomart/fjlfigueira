import Link from "next/link";
import { and, asc, eq, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { obterDb } from "@/db";
import { artigos, categorias, fotos } from "@/db/schema";
import { Mensagem } from "@/components/Mensagem";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { formatarQuantidade } from "@/lib/rotulos";

const POR_PAGINA = 50;
const FILTROS = {
  todos: "Todos",
  site: "No site",
  fora: "Fora do site",
  encomendar: "Stock negativo (encomendar)",
  sem_stock: "Sem stock",
  sem_foto: "Sem foto",
} as const;

export default async function ListaArtigos({ searchParams }: { searchParams: Parametros }) {
  await exigirAdministrador();
  const parametros = await searchParams;
  const q = (primeiro(parametros.q) ?? "").trim();
  const filtro = (primeiro(parametros.filtro) ?? "todos") as keyof typeof FILTROS;
  const pagina = Math.max(1, Number(primeiro(parametros.pagina)) || 1);

  const condicoes: SQL[] = [];
  if (q) {
    const termo = `%${q.replace(/[%_]/g, "")}%`;
    condicoes.push(
      or(ilike(artigos.nome, termo), ilike(artigos.codigo, termo), ilike(artigos.codigoBarras, termo), ilike(artigos.marca, termo))!,
    );
  }
  if (filtro === "site") condicoes.push(eq(artigos.visivelOnline, true));
  if (filtro === "fora") condicoes.push(eq(artigos.visivelOnline, false));
  if (filtro === "encomendar") condicoes.push(lt(artigos.stock, "0"));
  if (filtro === "sem_stock") condicoes.push(sql`${artigos.stock} <= 0`);
  if (filtro === "sem_foto") condicoes.push(sql`not exists (select 1 from fotos f where f.artigo_id = ${artigos.id})`);

  const db = obterDb();
  const onde = condicoes.length ? and(...condicoes) : undefined;
  const [lista, [{ total }]] = await Promise.all([
    db
      .select({
        id: artigos.id,
        codigo: artigos.codigo,
        nome: artigos.nome,
        preco: artigos.precoSemIvaCentimos,
        taxaIva: artigos.taxaIva,
        stock: artigos.stock,
        visivel: artigos.visivelOnline,
        ativo: artigos.ativo,
        categoria: categorias.nome,
        nFotos: sql<number>`(select count(*)::int from ${fotos} where ${fotos.artigoId} = ${artigos.id})`,
      })
      .from(artigos)
      .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
      .where(onde)
      .orderBy(asc(artigos.nome))
      .limit(POR_PAGINA)
      .offset((pagina - 1) * POR_PAGINA),
    db.select({ total: sql<number>`count(*)::int` }).from(artigos).where(onde),
  ]);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const link = (p: number) => `/admin/artigos?${new URLSearchParams({ q, filtro, pagina: String(p) })}`;

  return (
    <>
      <div className="em-linha" style={{ justifyContent: "space-between" }}>
        <h1>Artigos e stock</h1>
        <Link className="botao principal" href="/admin/artigos/novo">
          Novo artigo
        </Link>
      </div>
      <Mensagem parametros={parametros} />
      <form className="em-linha" action="/admin/artigos" style={{ marginBottom: 16 }}>
        <input name="q" defaultValue={q} placeholder="Nome, código, código de barras ou marca" style={{ minWidth: 300 }} />
        <select name="filtro" defaultValue={filtro}>
          {Object.entries(FILTROS).map(([v, t]) => (
            <option key={v} value={v}>
              {t}
            </option>
          ))}
        </select>
        <button type="submit">Procurar</button>
        <span className="discreto">{total} artigos</span>
      </form>
      <table className="tabela">
        <thead>
          <tr>
            <th>Código</th>
            <th>Nome</th>
            <th>Categoria</th>
            <th className="num">Preço c/ IVA</th>
            <th className="num">Stock</th>
            <th>Site</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((a) => (
            <tr key={a.id}>
              <td>{a.codigo}</td>
              <td>
                <Link href={`/admin/artigos/${a.id}`}>{a.nome}</Link>
                {a.nFotos === 0 ? <span className="discreto"> · sem foto</span> : null}
              </td>
              <td>{a.categoria ?? <span className="discreto">—</span>}</td>
              <td className="num">{formatarEuros(precoComIvaCentimos(a.preco, a.taxaIva))}</td>
              <td className="num" style={Number(a.stock) < 0 ? { color: "var(--aviso)" } : undefined}>
                {formatarQuantidade(a.stock)}
              </td>
              <td>
                {!a.ativo ? (
                  <span className="etiqueta">Inativo</span>
                ) : a.visivel ? (
                  <span className="etiqueta destaque">Sim</span>
                ) : (
                  <span className="etiqueta">Não</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {paginas > 1 ? (
        <p className="em-linha">
          {pagina > 1 ? <Link href={link(pagina - 1)}>← Anterior</Link> : null}
          <span className="discreto">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas ? <Link href={link(pagina + 1)}>Seguinte →</Link> : null}
        </p>
      ) : null}
    </>
  );
}
