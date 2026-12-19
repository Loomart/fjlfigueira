import Link from "next/link";
import { Suspense } from "react";
import { obterDb, urlBaseDeDados } from "@/db";
import { listarArtigos, listarCategoriasPrincipais, lerOrdenacao, ORDENACOES } from "@/lib/catalogo";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import styles from "./page.module.css";

type Parametros = Promise<{ [chave: string]: string | string[] | undefined }>;

function primeiro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  if (!urlBaseDeDados()) {
    return <p className={styles.vazio}>A base de dados ainda não está configurada (falta DATABASE_URL).</p>;
  }

  const parametros = await searchParams;
  const categoria = primeiro(parametros.categoria);
  const ordenacao = lerOrdenacao(primeiro(parametros.ordem));
  const db = obterDb();
  const [lista, principais] = await Promise.all([
    listarArtigos(db, { categoria, ordenacao }),
    listarCategoriasPrincipais(db),
  ]);

  return (
    <>
      <div className={styles.barra}>
        <ul className={styles.categorias} aria-label="Categorias">
          <li>
            <Link href="/" aria-current={categoria ? undefined : "page"}>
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
        <p className={styles.vazio}>Não há artigos nesta categoria.</p>
      ) : (
        <ul className={styles.grelha}>
          {lista.map((a) => {
            const estado = estadoStock(Number(a.stock));
            return (
              <li key={a.codigo} className={styles.cartao}>
                <div className={styles.imagem} aria-hidden="true">
                  Imagem em breve
                </div>
                <p className={styles.nome}>{a.nome}</p>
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
    </>
  );
}

export default function Pagina({ searchParams }: { searchParams: Parametros }) {
  return (
    <main className={styles.pagina}>
      <header className={styles.cabecalho}>
        <h1>Loja online</h1>
        <p>Informática, material escolar e de escritório, e mobiliário.</p>
      </header>
      <Suspense fallback={<p className={styles.vazio}>A carregar artigos…</p>}>
        <Catalogo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
