import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { Icone, iconeCategoria } from "@/components/Icone";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import {
  ARTIGOS_POR_PAGINA,
  listarArtigos,
  listarCategoriasPrincipais,
  lerOrdenacao,
  obterCategoria,
  ORDENACOES,
} from "@/lib/catalogo";
import { primeiro, type Parametros } from "@/lib/formularios";
import { formatarEuros, precoComIvaCentimos } from "@/lib/precos";
import { EMPRESA } from "@/lib/empresa";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import { adicionarAoCarrinho } from "./carrinho/acoes";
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
  const [{ artigos: lista, total }, principais, escolhida] = await Promise.all([
    listarArtigos(db, { categoria, ordenacao, q, pagina }),
    listarCategoriasPrincipais(db),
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
  const inicio = !categoria && !q && pagina === 1;
  // Subcategorias mostradas sempre em relação à categoria principal.
  const principal = escolhida?.pai ?? escolhida;

  return (
    <main>
      {inicio ? (
        <section className={styles.destaque}>
          <div className={styles.destaqueInterior}>
            <div className={styles.destaqueTexto}>
              <p className={styles.sobretitulo}>{EMPRESA.slogan}</p>
              <h1>Tudo para o escritório, a escola e a informática</h1>
              <p>
                Material de escritório e escolar, equipamento informático e mobiliário, com os mesmos preços da loja
                física. Envio para todo o país ou levantamento na loja.
              </p>
              <div className={styles.destaqueAcoes}>
                <a href="#artigos" className="botao principal">
                  Ver artigos <Icone nome="seta" tamanho={16} />
                </a>
                <Link href="/info/contactos" className={`botao ${styles.botaoClaro}`}>
                  Pedir orçamento
                </Link>
              </div>
            </div>
            <div className={styles.destaqueCartao} aria-hidden="true">
              <span className={styles.forma} />
              <ul>
                <li>
                  <Icone nome="telemovel" /> Pague com MB WAY
                </li>
                <li>
                  <Icone nome="camiao" /> Envio por transportadora
                </li>
                <li>
                  <Icone nome="loja" /> Levante na loja sem custos
                </li>
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      <div className={styles.pagina}>
        {inicio && principais.length > 0 ? (
          <section className={styles.secao} aria-labelledby="titulo-categorias">
            <h2 id="titulo-categorias" className={styles.tituloSecao}>
              Comprar por categoria
            </h2>
            <ul className={styles.mosaico}>
              {principais.map((c) => (
                <li key={c.slug}>
                  <Link href={`/?categoria=${c.slug}`}>
                    <span className={styles.mosaicoIcone}>
                      <Icone nome={iconeCategoria(c.slug)} tamanho={24} />
                    </span>
                    <span>{c.nome}</span>
                    <Icone nome="seta" tamanho={16} className={styles.mosaicoSeta} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!inicio ? (
          <nav className={styles.migalhas} aria-label="Caminho">
            <Link href="/">Início</Link>
            {escolhida?.pai ? (
              <>
                <span aria-hidden="true">/</span>
                <Link href={`/?categoria=${escolhida.pai.slug}`}>{escolhida.pai.nome}</Link>
              </>
            ) : null}
            {escolhida ? (
              <>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{escolhida.nome}</span>
              </>
            ) : null}
            {q ? (
              <>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Pesquisa</span>
              </>
            ) : null}
          </nav>
        ) : null}

        <div className={styles.cabecalho} id="artigos">
          <div>
            <h1 className={inicio ? styles.tituloSecao : undefined}>
              {q ? `Resultados para “${q}”` : escolhida ? escolhida.nome : "Todos os artigos"}
            </h1>
            <p className={styles.contagem}>
              {total} {total === 1 ? "artigo" : "artigos"} · preços com IVA incluído
            </p>
          </div>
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

        {escolhida && principal && escolhida.filhas.length > 0 ? (
          <ul className={styles.filtros} aria-label="Subcategorias">
            <li>
              <Link href={`/?categoria=${principal.slug}`} aria-current={escolhida?.pai ? undefined : "page"}>
                Tudo em {principal.nome}
              </Link>
            </li>
            {escolhida.filhas.map((f) => (
              <li key={f.slug}>
                <Link href={`/?categoria=${f.slug}`} aria-current={categoria === f.slug ? "page" : undefined}>
                  {f.nome}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {lista.length === 0 ? (
          <div className={styles.vazio}>
            <Icone nome="procurar" tamanho={28} />
            <p>{q ? "Não encontrámos artigos com essa pesquisa." : "Não há artigos nesta categoria."}</p>
            <Link href="/" className="botao">
              Ver todos os artigos
            </Link>
          </div>
        ) : (
          <ul className={styles.grelha}>
            {lista.map((a) => {
              const estado = estadoStock(Number(a.stock));
              return (
                <li key={a.codigo} className={styles.cartao}>
                  <Link href={`/produto/${encodeURIComponent(a.codigo)}`} className={styles.ligacao}>
                    <ImagemArtigo ficheiro={a.foto} nome={a.nome} className={styles.imagem} />
                    <span className={styles.categoria}>{[a.marca, a.categoria].filter(Boolean).join(" · ") || "\u00a0"}</span>
                    <span className={styles.nome}>{a.nome}</span>
                  </Link>
                  <div className={styles.rodapeCartao}>
                    <div>
                      <p className={styles.preco}>{formatarEuros(precoComIvaCentimos(a.precoSemIvaCentimos, a.taxaIva))}</p>
                      <p className={`${styles.stock} ${styles[`stock_${estado}`]}`}>{textoEstadoStock[estado]}</p>
                    </div>
                    <form action={adicionarAoCarrinho.bind(null, a.codigo)}>
                      <button type="submit" className={styles.botaoCarrinho} aria-label={`Adicionar ${a.nome} ao carrinho`}>
                        <Icone nome="carrinho" tamanho={18} />
                      </button>
                    </form>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {paginas > 1 ? (
          <nav className={styles.paginacao} aria-label="Páginas">
            {pagina > 1 ? (
              <Link className="botao" href={link(pagina - 1)}>
                ← Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="discreto">
              Página {pagina} de {paginas}
            </span>
            {pagina < paginas ? (
              <Link className="botao" href={link(pagina + 1)}>
                Seguinte →
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </div>
    </main>
  );
}
