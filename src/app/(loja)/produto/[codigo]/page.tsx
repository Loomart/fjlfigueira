import type { Metadata } from "next";
import Link from "next/link";
import { Icone, iconeSubcategoria } from "@/components/Icone";
import { CORES_TOM, tomCategoria } from "@/lib/tons";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { obterDb } from "@/db";
import { artigos, categorias, fotos } from "@/db/schema";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import { Preco } from "@/components/Preco";
import { precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import { listarArtigos } from "@/lib/catalogo";
import { CartaoArtigo } from "../../CartaoArtigo";
import { adicionarAoCarrinho, comprarAgora } from "../../carrinho/acoes";
import styles from "./produto.module.css";

type Props = { params: Promise<{ codigo: string }> };

async function obterArtigo(codigo: string) {
  const db = obterDb();
  const pai = alias(categorias, "pai");
  const [artigo] = await db
    .select({
      id: artigos.id,
      codigo: artigos.codigo,
      nome: artigos.nome,
      descricao: artigos.descricao,
      marca: artigos.marca,
      precoSemIvaCentimos: artigos.precoSemIvaCentimos,
      taxaIva: artigos.taxaIva,
      stock: artigos.stock,
      unidade: artigos.unidade,
      categoria: categorias.nome,
      categoriaSlug: categorias.slug,
      categoriaPai: pai.nome,
      categoriaPaiSlug: pai.slug,
      orcamento: categorias.exigeOrcamentoPortes,
      orcamentoPai: pai.exigeOrcamentoPortes,
    })
    .from(artigos)
    .leftJoin(categorias, eq(artigos.categoriaId, categorias.id))
    .leftJoin(pai, eq(categorias.paiId, pai.id))
    .where(and(eq(artigos.codigo, codigo), eq(artigos.visivelOnline, true), eq(artigos.ativo, true)))
    .limit(1);
  if (!artigo) return null;
  const listaFotos = await db
    .select()
    .from(fotos)
    .where(eq(fotos.artigoId, artigo.id))
    .orderBy(asc(fotos.ordem), asc(fotos.id));
  return { ...artigo, fotos: listaFotos };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artigo = await obterArtigo(decodeURIComponent((await params).codigo));
  return { title: artigo ? `${artigo.nome}` : "Artigo não encontrado" };
}

export default async function Produto({ params }: Props) {
  const artigo = await obterArtigo(decodeURIComponent((await params).codigo));
  if (!artigo) notFound();
  const estado = estadoStock(Number(artigo.stock));
  const preco = precoComIvaCentimos(artigo.precoSemIvaCentimos, artigo.taxaIva);
  const slugRelacionados = artigo.categoriaSlug ?? artigo.categoriaPaiSlug;
  const tom = CORES_TOM[tomCategoria(slugRelacionados)];
  const relacionados = slugRelacionados
    ? (
        await listarArtigos(obterDb(), {
          categoria: slugRelacionados,
          ordenacao: "disponibilidade",
          porPagina: 12,
          excluirCodigo: artigo.codigo,
        })
      ).artigos
    : [];

  return (
    <main className={styles.pagina}>
      <nav className={styles.migalhas} aria-label="Caminho">
        <Link href="/">Início</Link>
        {artigo.categoriaPai ? (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`/?categoria=${artigo.categoriaPaiSlug}`}>{artigo.categoriaPai}</Link>
          </>
        ) : null}
        {artigo.categoria ? (
          <>
            <span aria-hidden="true">›</span>
            <Link href={`/?categoria=${artigo.categoriaSlug}`}>{artigo.categoria}</Link>
          </>
        ) : null}
      </nav>
      <div className={styles.produto}>
        <div className={styles.galeria}>
          <ImagemArtigo
            ficheiro={artigo.fotos[0]?.ficheiro ?? null}
            nome={artigo.nome}
            categoria={artigo.categoriaSlug ?? artigo.categoriaPaiSlug}
            className={styles.principal}
          />
          {artigo.fotos.length > 1 ? (
            <ul className={styles.miniaturas}>
              {artigo.fotos.slice(1).map((f) => (
                <li key={f.id}>
                  <a href={`/imagens/${f.ficheiro}`} target="_blank" rel="noopener">
                    <ImagemArtigo ficheiro={f.ficheiro} nome={artigo.nome} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className={styles.info}>
          {artigo.categoria && slugRelacionados ? (
            <Link
              href={`/?categoria=${slugRelacionados}`}
              className={styles.chipCategoria}
              style={{ color: tom.cor, background: tom.fundo }}
            >
              <Icone nome={iconeSubcategoria(slugRelacionados)} tamanho={15} />
              {artigo.categoria}
            </Link>
          ) : null}
          <h1>{artigo.nome}</h1>
          <p className={styles.referencia}>
            {artigo.marca ? (
              <>
                Marca: <strong>{artigo.marca}</strong> ·{" "}
              </>
            ) : null}
            Ref. {artigo.codigo}
          </p>
          <hr />
          <Preco centimos={preco} tamanho="grande" />
          <p className={styles.iva}>IVA incluído ({artigo.taxaIva}%)</p>
          <hr />
          {artigo.descricao ? (
            <section className={styles.descricao}>
              <h2>Sobre este artigo</h2>
              <div>{artigo.descricao}</div>
            </section>
          ) : null}
          <ul className={styles.vantagens}>
            <li>
              <span className={styles.vantagemIcone}>
                <Icone nome="camiao" tamanho={20} />
              </span>
              <span>Envio para todo o país</span>
            </li>
            <li>
              <span className={styles.vantagemIcone}>
                <Icone nome="loja" tamanho={20} />
              </span>
              <span>Levantamento grátis na loja</span>
            </li>
            <li>
              <span className={styles.vantagemIcone}>
                <Icone nome="telemovel" tamanho={20} />
              </span>
              <span>MB WAY, cartão ou Multibanco</span>
            </li>
            <li>
              <span className={styles.vantagemIcone}>
                <Icone nome="recibo" tamanho={20} />
              </span>
              <span>Fatura com NIF</span>
            </li>
          </ul>
        </div>

        <aside className={styles.compra} aria-label="Comprar">
          <Preco centimos={preco} />
          <p className={styles.iva}>IVA incluído</p>
          <p className={`${styles.stock} ${styles[`stock_${estado}`]}`}>
            <span className={styles.ponto} aria-hidden="true" />
            {textoEstadoStock[estado]}
          </p>
          {estado === "sob_encomenda" ? (
            <p className={styles.nota}>Encomendamos ao fornecedor e avisamos quando chegar.</p>
          ) : null}
          {artigo.orcamento || artigo.orcamentoPai ? (
            <p className={styles.nota}>
              Artigo de grande volume: o envio tem orçamento de portes. Pode levantar na loja sem custos.
            </p>
          ) : null}
          <form action={adicionarAoCarrinho.bind(null, artigo.codigo)} className={styles.adicionar}>
            <label htmlFor="quantidade">Quantidade:</label>
            <select id="quantidade" name="quantidade" defaultValue="1">
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <button type="submit" className={`principal ${styles.botaoComprar}`}>
              Adicionar ao carrinho
            </button>
            <button type="submit" formAction={comprarAgora.bind(null, artigo.codigo)} className={styles.botaoAgora}>
              Comprar agora
            </button>
          </form>
          <dl className={styles.detalhes}>
            <dt>Envio</dt>
            <dd>Transportadora</dd>
            <dt>Levantamento</dt>
            <dd>Na loja, grátis</dd>
            <dt>Pagamento</dt>
            <dd>Seguro</dd>
          </dl>
          <p className={styles.seguro}>
            <Icone nome="cadeado" tamanho={14} /> Pagamento seguro com MB WAY, cartão ou Multibanco
          </p>
        </aside>
      </div>

      {relacionados.length > 0 ? (
        <section className={styles.relacionados} aria-labelledby="titulo-relacionados">
          <h2 id="titulo-relacionados">Artigos relacionados</h2>
          <ul data-memoria-scroll>
            {relacionados.map((a) => (
              <li key={a.codigo}>
                <CartaoArtigo artigo={a} compacto />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <form action={adicionarAoCarrinho.bind(null, artigo.codigo)} className={styles.barraCompra}>
        <Preco centimos={preco} />
        <button type="submit" className="principal">
          <Icone nome="carrinho" tamanho={18} /> Adicionar
        </button>
      </form>
    </main>
  );
}
