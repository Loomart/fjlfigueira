import Link from "next/link";
import { ImagemArtigo } from "@/components/ImagemArtigo";
import { Preco } from "@/components/Preco";
import { precoComIvaCentimos } from "@/lib/precos";
import { estadoStock, textoEstadoStock } from "@/lib/stock";
import { adicionarAoCarrinho } from "./carrinho/acoes";
import styles from "./cartao.module.css";

export type ArtigoCartao = {
  codigo: string;
  nome: string;
  marca: string | null;
  precoSemIvaCentimos: number;
  taxaIva: number;
  stock: string;
  categoria: string | null;
  categoriaSlug?: string | null;
  foto: string | null;
};

/** Cartão de artigo usado nas grelhas, nas montras e nos artigos relacionados. */
export function CartaoArtigo({ artigo: a, compacto = false }: { artigo: ArtigoCartao; compacto?: boolean }) {
  const estado = estadoStock(Number(a.stock));
  const href = `/produto/${encodeURIComponent(a.codigo)}`;
  return (
    <div className={`${styles.cartao} ${compacto ? styles.compacto : ""}`}>
      <Link href={href} className={styles.ligacaoImagem} tabIndex={-1} aria-hidden="true">
        <ImagemArtigo ficheiro={a.foto} nome={a.nome} categoria={a.categoriaSlug} className={styles.imagem} />
      </Link>
      <div className={styles.corpo}>
        <Link href={href} className={styles.nome}>
          {a.nome}
        </Link>
        {a.marca || a.categoria ? (
          <span className={styles.categoria}>{[a.marca, a.categoria].filter(Boolean).join(" · ")}</span>
        ) : null}
        <Preco centimos={precoComIvaCentimos(a.precoSemIvaCentimos, a.taxaIva)} />
        <span className={styles.iva}>IVA incluído</span>
        <span className={`${styles.stock} ${styles[`stock_${estado}`]}`}>{textoEstadoStock[estado]}</span>
        {compacto ? null : (
          <form action={adicionarAoCarrinho.bind(null, a.codigo)} className={styles.formCarrinho}>
            <button type="submit" className={`principal ${styles.botaoCarrinho}`}>
              Adicionar ao carrinho
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
