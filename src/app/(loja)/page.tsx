import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { Icone, iconeCategoria } from "@/components/Icone";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import { Preco } from "@/components/Preco";
import {
  ARTIGOS_POR_PAGINA,
  listarArtigos,
  listarArvoreCategorias,
  lerOrdenacao,
  obterCategoria,
  ORDENACOES,
} from "@/lib/catalogo";
import { primeiro, type Parametros } from "@/lib/formularios";
import { precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import { adicionarAoCarrinho } from "./carrinho/acoes";
import styles from "./page.module.css";

export default async function Catalogo({ searchParams }: { searchParams: Parametros }) {
  if (!urlBaseDeDados()) {
    return (
      <main className={styles.pagina}>
        <p>A base de dados ainda não está configurada (falta DATABASE_URL).</p>
      </main>
    );
  }

  const parametros = await searchParams;
  const categoria = primeiro(parametros.categoria) || undefined;
  const q = primeiro(parametros.q)?.slice(0, 100) || undefined;
  const ordenacao = lerOrdenacao(primeiro(parametros.ordem));
  const pagina = Math.max(1, Number(primeiro(parametros.pagina)) || 1);
  const db = obterDb();
  const [{ artigos: lista, total }, arvore, escolhida] = await Promise.all([
    listarArtigos(db, { categoria, ordenacao, q, pagina }),
    listarArvoreCategorias(db),
    categoria ? obterCategoria(db, categoria) : Promise.resolve(null),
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
  const comPesquisa = (slug: string) => `/?categoria=${slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  const inicio = !categoria && !q;
  const principal = escolhida?.pai ?? escolhida;
  const primeiroN = total === 0 ? 0 : (pagina - 1) * ARTIGOS_POR_PAGINA + 1;
  const ultimoN = Math.min(total, pagina * ARTIGOS_POR_PAGINA);

  const grelha =
    lista.length === 0 ? (
      <div className={styles.vazio}>
        <p>
          <strong>{q ? `Não encontrámos resultados para “${q}”.` : "Não há artigos nesta categoria."}</strong>
        </p>
        <p>Experimente outras palavras ou procure por categoria.</p>
        <Link href="/" className="botao">
          Ver todos os artigos
        </Link>
      </div>
    ) : (
      <ul className={styles.grelha}>
        {lista.map((a) => {
          const estado = estadoStock(Number(a.stock));
          const href = `/produto/${encodeURIComponent(a.codigo)}`;
          return (
            <li key={a.codigo} className={styles.cartao}>
              <Link href={href} className={styles.ligacaoImagem} tabIndex={-1} aria-hidden="true">
                <ImagemArtigo ficheiro={a.foto} nome={a.nome} className={styles.imagem} />
              </Link>
              <div className={styles.corpoCartao}>
                <Link href={href} className={styles.nome}>
                  {a.nome}
                </Link>
                {a.marca || a.categoria ? (
                  <span className={styles.categoria}>{[a.marca, a.categoria].filter(Boolean).join(" · ")}</span>
                ) : null}
                <Preco centimos={precoComIvaCentimos(a.precoSemIvaCentimos, a.taxaIva)} />
                <span className={styles.iva}>IVA incluído</span>
                <span className={`${styles.stock} ${styles[`stock_${estado}`]}`}>{textoEstadoStock[estado]}</span>
                <form action={adicionarAoCarrinho.bind(null, a.codigo)} className={styles.formCarrinho}>
                  <button type="submit" className={`principal ${styles.botaoCarrinho}`}>
                    Adicionar ao carrinho
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    );

  const paginacao =
    paginas > 1 ? (
      <nav className={styles.paginacao} aria-label="Páginas">
        {pagina > 1 ? (
          <Link href={link(pagina - 1)}>‹ Anterior</Link>
        ) : (
          <span className={styles.desativado}>‹ Anterior</span>
        )}
        {Array.from({ length: paginas }, (_, i) => i + 1).map((n) =>
          n === pagina ? (
            <span key={n} aria-current="page">
              {n}
            </span>
          ) : (
            <Link key={n} href={link(n)}>
              {n}
            </Link>
          ),
        )}
        {pagina < paginas ? (
          <Link href={link(pagina + 1)}>Seguinte ›</Link>
        ) : (
          <span className={styles.desativado}>Seguinte ›</span>
        )}
      </nav>
    ) : null;

  const ordenar = (
    <form className={styles.ordenar} action="/">
      {categoria ? <input type="hidden" name="categoria" value={categoria} /> : null}
      {q ? <input type="hidden" name="q" value={q} /> : null}
      <label htmlFor="ordem">Ordenar por:</label>
      <select id="ordem" name="ordem" defaultValue={ordenacao}>
        {Object.entries(ORDENACOES).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
      <button type="submit">Aplicar</button>
    </form>
  );

  if (inicio) {
    return (
      <main>
        <section className={styles.faixa}>
          <div className={styles.faixaInterior}>
            <div>
              <p className={styles.faixaSobretitulo}>Informática · Escritório · Escola · Mobiliário</p>
              <h1>Tudo para o escritório e a escola, com os preços da loja</h1>
              <p>Envio para todo o país ou levantamento grátis na loja. Pague com MB WAY, cartão ou Multibanco.</p>
            </div>
            <div className={styles.faixaLogotipo}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logotipo.svg" alt="" />
            </div>
          </div>
        </section>

        <div className={styles.paginaInicio}>
          <ul className={styles.blocos}>
            {arvore.map((c) => (
              <li key={c.slug} className={styles.bloco}>
                <h2>{c.nome}</h2>
                <ul className={styles.blocoGrelha}>
                  {c.filhas.slice(0, 4).map((f) => (
                    <li key={f.slug}>
                      <Link href={`/?categoria=${f.slug}`}>
                        <span className={styles.blocoIcone}>
                          <Icone nome={iconeCategoria(c.slug)} tamanho={30} />
                        </span>
                        <span>{f.nome}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/?categoria=${c.slug}`} className={styles.verMais}>
                  Ver tudo em {c.nome}
                </Link>
              </li>
            ))}
          </ul>

          <section className={styles.painelArtigos}>
            <div className={styles.cabecalhoInicio}>
              <h2>Todos os artigos</h2>
              {ordenar}
            </div>
            {grelha}
            {paginacao}
          </section>
        </div>
      </main>
    );
  }

  return (
    <main>
      <div className={styles.barraResultados}>
        <p>
          {total === 0 ? "0 resultados" : `${primeiroN}–${ultimoN} de ${total} resultados`}
          {q ? (
            <>
              {" "}
              para <strong className={styles.termo}>“{q}”</strong>
            </>
          ) : null}
          {escolhida ? (
            <>
              {" "}
              em <strong>{escolhida.nome}</strong>
            </>
          ) : null}
        </p>
        {ordenar}
      </div>

      <div className={styles.pagina}>
        <aside className={styles.filtros} aria-label="Filtros">
          <h2>Categoria</h2>
          <ul>
            <li>
              <Link href={q ? `/?q=${encodeURIComponent(q)}` : "/"} className={!categoria ? styles.ativo : undefined}>
                Todas as categorias
              </Link>
            </li>
            {arvore.map((c) => (
              <li key={c.slug}>
                <Link href={comPesquisa(c.slug)} className={principal?.slug === c.slug ? styles.ativo : undefined}>
                  {c.nome}
                </Link>
                {principal?.slug === c.slug && c.filhas.length > 0 ? (
                  <ul>
                    {c.filhas.map((f) => (
                      <li key={f.slug}>
                        <Link href={comPesquisa(f.slug)} className={categoria === f.slug ? styles.ativo : undefined}>
                          {f.nome}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
          <h2>Entrega</h2>
          <ul className={styles.notas}>
            <li>Envio para todo o país</li>
            <li>Levantamento grátis na loja</li>
          </ul>
        </aside>

        <section className={styles.resultados}>
          {escolhida ? (
            <nav className={styles.migalhas} aria-label="Caminho">
              <Link href="/">Início</Link>
              {escolhida.pai ? (
                <>
                  <span aria-hidden="true">›</span>
                  <Link href={`/?categoria=${escolhida.pai.slug}`}>{escolhida.pai.nome}</Link>
                </>
              ) : null}
              <span aria-hidden="true">›</span>
              <span aria-current="page">{escolhida.nome}</span>
            </nav>
          ) : null}
          <h1 className={styles.tituloResultados}>{q ? "Resultados" : (escolhida?.nome ?? "Artigos")}</h1>
          {grelha}
          {paginacao}
        </section>
      </div>
    </main>
  );
}
