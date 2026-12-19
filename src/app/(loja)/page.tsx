import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import {
  ARTIGOS_POR_PAGINA,
  listarArtigos,
  listarCategoriasPrincipais,
  lerOrdenacao,
  ORDENACOES,
} from "@/lib/catalogo";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import styles from "./page.module.css";

export default async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  if (!urlBaseDeDados()) {
    return (
      <main className={styles.pagina}>
        <p className={styles.vazio}>A base de dados ainda não está configurada (falta DATABASE_URL).</p>
      </main>
    );
  }

  const parametros = await searchParams;
  const categoria = primeiro(parametros.categoria);
  const q = primeiro(parametros.q)?.slice(0, 100);
  const ordenacao = lerOrdenacao(primeiro(parametros.ordem));
  const pagina = Math.max(1, Number(primeiro(parametros.pagina)) || 1);
  const db = obterDb();
  const [{ artigos: lista, total }, principais] = await Promise.all([
    listarArtigos(db, { categoria, ordenacao, q, pagina }),
    listarCategoriasPrincipais(db),
  ]);
  const paginas = Math.max(1, Math.ceil(total / ARTIGOS_POR_PAGINA));
  const link = (p: number) => {
    const u = new URLSearchParams();
    if (categoria) u.set("categoria", categoria);
    if (q) u.set("q", q);
    if (ordenacao !== "relevancia") u.set("ordem", ordenacao);
    if (p > 1) u.set("pagina", String(p));
    const texto = u.toString();
    return texto ? `/?${texto}` : "/";
  };

  return (
    <main className={styles.pagina}>
      <header className={styles.cabecalho}>
        <h1>{q ? `Resultados para “${q}”` : "Informática, escritório e escola"}</h1>
        <p>{q ? `${total} artigos encontrados.` : "Material escolar e de escritório, informática e mobiliário. Preços com IVA incluído."}</p>
      </header>
      <div className={styles.barra}>
        <ul className={styles.categorias} aria-label="Categorias">
          <li>
            <Link href="/" aria-current={categoria || q ? undefined : "page"}>
              Tudo
            </Link>
          </li>
          {principais.map((c) => (
            <li key={c.slug}>
              <Link href={`/?categoria=${c.slug}`} aria-current={categoria === c.slug ? "page" : undefined}>
                {c.nome}
              </Link>
            </li>
          ))}
        </ul>
        <form className={styles.ordenar} action="/">
          {categoria ? <input type="hidden" name="categoria" value={categoria} /> : null}
          {q ? <input type="hidden" name="q" value={q} /> : null}
          <label htmlFor="ordem">Ordenar por</label>
          <select id="ordem" name="ordem" defaultValue={ordenacao}>
            {Object.entries(ORDENACOES).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
          <button type="submit">Aplicar</button>
        </form>
      </div>

      {lista.length === 0 ? (
        <p className={styles.vazio}>{q ? "Não encontrámos artigos com essa pesquisa." : "Não há artigos nesta categoria."}</p>
      ) : (
        <ul className={styles.grelha}>
          {lista.map((a) => {
            const estado = estadoStock(Number(a.stock));
            return (
              <li key={a.codigo} className={styles.cartao}>
                <Link href={`/produto/${encodeURIComponent(a.codigo)}`} className={styles.ligacao}>
                  <ImagemArtigo ficheiro={a.foto} nome={a.nome} className={styles.imagem} />
                  <p className={styles.nome}>{a.nome}</p>
                </Link>
                <p className={styles.detalhe}>{[a.marca, a.categoria].filter(Boolean).join(" · ") || "\u00a0"}</p>
                <p className={styles.preco}>{formatarEuros(precoComIvaCentimos(a.precoSemIvaCentimos, a.taxaIva))}</p>
                <p className={`${styles.detalhe} ${estado === "sob_encomenda" ? styles.stock_sob_encomenda : ""}`}>
                  {textoEstadoStock[estado]} · IVA incluído
                </p>
              </li>
            );
          })}
        </ul>
      )}

      {paginas > 1 ? (
        <nav className={styles.paginacao} aria-label="Páginas">
          {pagina > 1 ? <Link href={link(pagina - 1)}>← Anterior</Link> : <span />}
          <span>
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas ? <Link href={link(pagina + 1)}>Seguinte →</Link> : <span />}
        </nav>
      ) : null}
    </main>
  );
}
