import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { Icone, iconeCategoria, iconeSubcategoria } from "@/components/Icone";
import { tomCategoria, type Tom } from "@/lib/tons";
import {
  ARTIGOS_POR_PAGINA,
  FAIXAS_PRECO,
  lerFaixaPreco,
  listarArtigos,
  listarArvoreCategorias,
  listarMarcas,
  lerOrdenacao,
  obterCategoria,
  ORDENACOES,
} from "@/lib/catalogo";
import { primeiro, type Parametros } from "@/lib/formularios";
import { CartaoArtigo } from "./CartaoArtigo";
import styles from "./page.module.css";

/** Cores dos blocos de categoria na página inicial, tiradas do logótipo. */
const TONS: Record<Tom, string> = {
  verde: styles.tomVerde,
  amarelo: styles.tomAmarelo,
  bordeaux: styles.tomBordeaux,
  folha: styles.tomFolha,
  mel: styles.tomMel,
};

/** Artigos por montra na página inicial. */
const POR_MONTRA = 12;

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
  const q = primeiro(parametros.q)?.slice(0, 100).trim() || undefined;
  const ordenacao = lerOrdenacao(primeiro(parametros.ordem));
  const pagina = Math.max(1, Number(primeiro(parametros.pagina)) || 1);
  const preco = lerFaixaPreco(primeiro(parametros.preco));
  const emStock = primeiro(parametros.stock) === "1";
  const marca = primeiro(parametros.marca)?.slice(0, 80) || undefined;
  const todos = primeiro(parametros.todos) === "1";
  const db = obterDb();
  const arvore = await listarArvoreCategorias(db);

  if (!categoria && !q && !todos && !preco && !emStock && !marca) {
    const montras = await Promise.all(
      arvore.map(async (c) => ({
        ...c,
        artigos: (await listarArtigos(db, { categoria: c.slug, ordenacao: "disponibilidade", porPagina: POR_MONTRA }))
          .artigos,
      })),
    );
    return <PaginaInicial montras={montras} />;
  }

  const opcoes = { categoria, q, ordenacao, pagina, preco, emStock, marca };
  const [{ artigos: lista, total }, escolhida, marcas] = await Promise.all([
    listarArtigos(db, opcoes),
    categoria ? obterCategoria(db, categoria) : Promise.resolve(null),
    listarMarcas(db, opcoes),
  ]);
  const paginas = Math.max(1, Math.ceil(total / ARTIGOS_POR_PAGINA));
  const principal = escolhida?.pai ?? escolhida;
  const primeiroN = total === 0 ? 0 : (pagina - 1) * ARTIGOS_POR_PAGINA + 1;
  const ultimoN = Math.min(total, pagina * ARTIGOS_POR_PAGINA);

  /** Endereço com os filtros atuais e as alterações indicadas (undefined retira o filtro). */
  const url = (mudancas: Record<string, string | undefined>) => {
    const atual: Record<string, string | undefined> = {
      categoria,
      q,
      preco,
      stock: emStock ? "1" : undefined,
      marca,
      ordem: ordenacao !== "relevancia" ? ordenacao : undefined,
      todos: todos && !categoria && !q ? "1" : undefined,
      ...mudancas,
    };
    if (!("pagina" in mudancas)) delete atual.pagina;
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(atual)) if (v) u.set(k, v);
    if (![...u.keys()].some((k) => k !== "ordem" && k !== "pagina")) u.set("todos", "1");
    return `/?${u.toString()}`;
  };
  const filtrosAtivos = Boolean(preco || emStock || marca);

  const filtros = (
    <>
      {filtrosAtivos ? (
        <p>
          <Link href={url({ preco: undefined, stock: undefined, marca: undefined })} className={styles.limpar}>
            ‹ Limpar filtros
          </Link>
        </p>
      ) : null}

      <h2>Categoria</h2>
      <ul>
        <li>
          <Link href={url({ categoria: undefined })} className={!categoria ? styles.ativo : undefined}>
            Todas as categorias
          </Link>
        </li>
        {arvore.map((c) => (
          <li key={c.slug}>
            <Link href={url({ categoria: c.slug })} className={principal?.slug === c.slug ? styles.ativo : undefined}>
              {c.nome}
            </Link>
            {principal?.slug === c.slug && c.filhas.length > 0 ? (
              <ul>
                {c.filhas.map((f) => (
                  <li key={f.slug}>
                    <Link href={url({ categoria: f.slug })} className={categoria === f.slug ? styles.ativo : undefined}>
                      {f.nome}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>

      <h2>Disponibilidade</h2>
      <ul>
        <li>
          <Link href={url({ stock: emStock ? undefined : "1" })} className={styles.caixa} aria-pressed={emStock}>
            <span className={styles.visto} aria-hidden="true">
              {emStock ? "✓" : ""}
            </span>
            Só artigos em stock
          </Link>
        </li>
      </ul>

      <h2>Preço</h2>
      <ul>
        {FAIXAS_PRECO.map((f) => (
          <li key={f.id}>
            <Link
              href={url({ preco: preco === f.id ? undefined : f.id })}
              className={preco === f.id ? styles.ativo : undefined}
            >
              {f.texto}
            </Link>
          </li>
        ))}
      </ul>

      {marcas.length > 0 ? (
        <>
          <h2>Marca</h2>
          <ul>
            {marcas.map((m) => (
              <li key={m.marca}>
                <Link
                  href={url({ marca: marca === m.marca ? undefined : m.marca })}
                  className={styles.caixa}
                  aria-pressed={marca === m.marca}
                >
                  <span className={styles.visto} aria-hidden="true">
                    {marca === m.marca ? "✓" : ""}
                  </span>
                  {m.marca} <span className={styles.contagem}>({m.n})</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );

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
        <form className={styles.ordenar} action="/">
          {Object.entries({
            categoria,
            q,
            preco,
            stock: emStock ? "1" : undefined,
            marca,
            todos: todos ? "1" : undefined,
          })
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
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
      </div>

      <div className={styles.pagina}>
        <aside className={styles.filtros} aria-label="Filtros">
          {filtros}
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
          <details className={styles.filtrosMovel}>
            <summary>Filtros{filtrosAtivos ? " (ativos)" : ""}</summary>
            <div className={styles.filtrosMovelConteudo}>{filtros}</div>
          </details>
          <h1 className={styles.tituloResultados}>{q ? "Resultados" : (escolhida?.nome ?? "Todos os artigos")}</h1>

          {filtrosAtivos ? (
            <ul className={styles.chips} aria-label="Filtros aplicados">
              {emStock ? (
                <li>
                  <Link href={url({ stock: undefined })}>Em stock ✕</Link>
                </li>
              ) : null}
              {preco ? (
                <li>
                  <Link href={url({ preco: undefined })}>{FAIXAS_PRECO.find((f) => f.id === preco)?.texto} ✕</Link>
                </li>
              ) : null}
              {marca ? (
                <li>
                  <Link href={url({ marca: undefined })}>{marca} ✕</Link>
                </li>
              ) : null}
            </ul>
          ) : null}

          {lista.length === 0 ? (
            <div className={styles.vazio}>
              <p>
                <strong>{q ? `Não encontrámos resultados para “${q}”.` : "Não há artigos com estes filtros."}</strong>
              </p>
              <p>Experimente outras palavras, retire filtros ou procure por categoria.</p>
              <Link href="/?todos=1" className="botao">
                Ver todos os artigos
              </Link>
            </div>
          ) : (
            <ul className={styles.grelha}>
              {lista.map((a) => (
                <li key={a.codigo}>
                  <CartaoArtigo artigo={a} />
                </li>
              ))}
            </ul>
          )}

          {paginas > 1 ? (
            <nav className={styles.paginacao} aria-label="Páginas">
              {pagina > 1 ? (
                <Link href={url({ pagina: String(pagina - 1) })}>‹ Anterior</Link>
              ) : (
                <span className={styles.desativado}>‹ Anterior</span>
              )}
              {Array.from({ length: paginas }, (_, i) => i + 1).map((n) =>
                n === pagina ? (
                  <span key={n} aria-current="page">
                    {n}
                  </span>
                ) : (
                  <Link key={n} href={url({ pagina: n > 1 ? String(n) : undefined })}>
                    {n}
                  </Link>
                ),
              )}
              {pagina < paginas ? (
                <Link href={url({ pagina: String(pagina + 1) })}>Seguinte ›</Link>
              ) : (
                <span className={styles.desativado}>Seguinte ›</span>
              )}
            </nav>
          ) : null}
        </section>
      </div>
    </main>
  );
}

type Montra = Awaited<ReturnType<typeof listarArvoreCategorias>>[number] & {
  artigos: Awaited<ReturnType<typeof listarArtigos>>["artigos"];
};

function PaginaInicial({ montras }: { montras: Montra[] }) {
  return (
    <main>
      <section className={styles.faixa}>
        <div className={styles.faixaInterior}>
          <div>
            <p className={styles.faixaSobretitulo}>Informática · Escritório · Escola · Mobiliário</p>
            <h1>Tudo para o escritório e a escola, com os preços da loja</h1>
            <ul className={styles.vantagens}>
              <li>
                <Icone nome="camiao" tamanho={20} /> Envio para todo o país
              </li>
              <li>
                <Icone nome="loja" tamanho={20} /> Levantamento grátis na loja
              </li>
              <li>
                <Icone nome="telemovel" tamanho={20} /> MB WAY, cartão ou Multibanco
              </li>
              <li>
                <Icone nome="recibo" tamanho={20} /> Fatura com NIF
              </li>
            </ul>
          </div>
        </div>
      </section>

      <div className={styles.paginaInicio}>
        <ul className={styles.blocos} data-memoria-scroll>
          {montras.map((c) => (
            <li key={c.slug} className={`${styles.bloco} ${TONS[tomCategoria(c.slug)]}`}>
              <Link href={`/?categoria=${c.slug}`} className={styles.blocoTopo}>
                <span className={styles.blocoSelo}>
                  <Icone nome={iconeCategoria(c.slug)} tamanho={22} />
                </span>
                <h2>{c.nome}</h2>
              </Link>
              <ul className={styles.blocoGrelha}>
                {c.filhas.slice(0, 4).map((f) => (
                  <li key={f.slug}>
                    <Link href={`/?categoria=${f.slug}`}>
                      <span className={styles.blocoIcone}>
                        <Icone nome={iconeSubcategoria(f.slug)} tamanho={34} />
                      </span>
                      <span className={styles.blocoNome}>{f.nome}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/?categoria=${c.slug}`} className={styles.verMais}>
                Ver tudo em {c.nome} <Icone nome="seta" tamanho={14} />
              </Link>
            </li>
          ))}
        </ul>

        {montras
          .filter((c) => c.artigos.length > 0)
          .map((c) => (
            <section
              key={c.slug}
              className={`${styles.montra} ${TONS[tomCategoria(c.slug)]}`}
              aria-labelledby={`montra-${c.slug}`}
            >
              <div className={styles.montraCabecalho}>
                <span className={styles.montraSelo}>
                  <Icone nome={iconeCategoria(c.slug)} tamanho={18} />
                </span>
                <h2 id={`montra-${c.slug}`}>Em destaque em {c.nome}</h2>
                <Link href={`/?categoria=${c.slug}`}>
                  Ver mais <Icone nome="seta" tamanho={14} />
                </Link>
              </div>
              <ul className={styles.montraFila} data-memoria-scroll>
                {c.artigos.map((a) => (
                  <li key={a.codigo}>
                    <CartaoArtigo artigo={a} compacto />
                  </li>
                ))}
              </ul>
            </section>
          ))}

        <p className={styles.verTodos}>
          <Link href="/?todos=1" className="botao principal">
            Ver todos os artigos
          </Link>
        </p>
      </div>
    </main>
  );
}
