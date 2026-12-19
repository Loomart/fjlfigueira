import Link from "next/link";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import styles from "./loja.module.css";

export default async function LayoutLoja({ children }: { children: React.ReactNode }) {
  const unidades = (await carrinhoAtual()).reduce((soma, l) => soma + l.quantidade, 0);
  return (
    <>
      <header className={styles.topo}>
        <div className={styles.topoInterior}>
          <Link href="/" className={styles.marca}>
            Loja online
          </Link>
          <form action="/" className={styles.pesquisa} role="search">
            <input name="q" type="search" placeholder="Procurar artigos" aria-label="Procurar artigos" />
            <button type="submit">Procurar</button>
          </form>
          <Link href="/carrinho" className={styles.carrinho}>
            Carrinho{unidades > 0 ? ` (${unidades})` : ""}
          </Link>
        </div>
      </header>
      {children}
      <footer className={styles.rodape}>
        <div className={styles.topoInterior}>
          <nav aria-label="Informações">
            <Link href="/info/envios-e-devolucoes">Envios e devoluções</Link>
            <Link href="/info/termos">Termos e condições</Link>
            <Link href="/info/privacidade">Privacidade</Link>
            <Link href="/info/contactos">Contactos</Link>
            <a href="https://www.livroreclamacoes.pt" rel="noopener noreferrer" target="_blank">
              Livro de Reclamações
            </a>
          </nav>
          <p>Pagamentos com MB WAY, cartão e referência Multibanco. Preços com IVA incluído.</p>
        </div>
      </footer>
    </>
  );
}
