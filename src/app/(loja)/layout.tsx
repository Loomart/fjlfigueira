import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { Icone, iconeCategoria } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { carrinhoAtual } from "@/lib/carrinho-servidor";
import { listarCategoriasPrincipais } from "@/lib/catalogo";
import { EMPRESA } from "@/lib/empresa";
import styles from "./loja.module.css";

export default async function LayoutLoja({ children }: { children: React.ReactNode }) {
  const [carrinho, principais] = await Promise.all([
    carrinhoAtual(),
    urlBaseDeDados() ? listarCategoriasPrincipais(obterDb()) : Promise.resolve([]),
  ]);
  const unidades = carrinho.reduce((soma, l) => soma + l.quantidade, 0);
  return (
    <div className={styles.loja}>
      <div className={styles.faixaInfo}>
        <div className={styles.interior}>
          <span>
            <Icone nome="camiao" tamanho={15} /> Envio para todo o país
          </span>
          <span>
            <Icone nome="loja" tamanho={15} /> Levantamento grátis na loja
          </span>
          <span className={styles.soLargo}>
            <Icone nome="telefone" tamanho={15} /> {EMPRESA.telefone}
          </span>
        </div>
      </div>
      <header className={styles.topo}>
        <div className={`${styles.interior} ${styles.topoInterior}`}>
          <Link href="/" className={styles.ligacaoMarca} aria-label={`${EMPRESA.marca}: página inicial`}>
            <Marca />
          </Link>
          <form action="/" className={styles.pesquisa} role="search">
            <Icone nome="procurar" className={styles.pesquisaIcone} />
            <input name="q" type="search" placeholder="Procurar artigos, marcas ou referências" aria-label="Procurar artigos" />
            <button type="submit" className="principal">
              Procurar
            </button>
          </form>
          <Link href="/carrinho" className={styles.carrinho}>
            <span className={styles.carrinhoIcone}>
              <Icone nome="carrinho" tamanho={22} />
              {unidades > 0 ? <span className={styles.contador}>{unidades}</span> : null}
            </span>
            <span className={styles.soLargo}>Carrinho</span>
          </Link>
        </div>
        {principais.length > 0 ? (
          <nav className={styles.categorias} aria-label="Categorias">
            <ul className={styles.interior}>
              {principais.map((c) => (
                <li key={c.slug}>
                  <Link href={`/?categoria=${c.slug}`}>
                    <Icone nome={iconeCategoria(c.slug)} tamanho={16} />
                    {c.nome}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </header>

      <div className={styles.corpo}>{children}</div>

      <section className={styles.vantagens} aria-label="Vantagens">
        <div className={styles.interior}>
          <div>
            <Icone nome="camiao" tamanho={26} />
            <p>
              <strong>Envio para todo o país</strong>
              <span>Por transportadora, com acompanhamento.</span>
            </p>
          </div>
          <div>
            <Icone nome="loja" tamanho={26} />
            <p>
              <strong>Levantamento na loja</strong>
              <span>Sem custos de envio.</span>
            </p>
          </div>
          <div>
            <Icone nome="telemovel" tamanho={26} />
            <p>
              <strong>MB WAY, cartão e Multibanco</strong>
              <span>Pagamento seguro.</span>
            </p>
          </div>
          <div>
            <Icone nome="escudo" tamanho={26} />
            <p>
              <strong>Fatura com NIF</strong>
              <span>Para particulares e empresas.</span>
            </p>
          </div>
        </div>
      </section>

      <footer className={styles.rodape}>
        <div className={`${styles.interior} ${styles.rodapeColunas}`}>
          <div>
            <Marca claro />
            <p className={styles.rodapeTexto}>Informática, material escolar e de escritório, e mobiliário.</p>
          </div>
          <div>
            <h2>Loja</h2>
            <ul>
              {principais.map((c) => (
                <li key={c.slug}>
                  <Link href={`/?categoria=${c.slug}`}>{c.nome}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Apoio ao cliente</h2>
            <ul>
              <li>
                <Link href="/info/envios-e-devolucoes">Envios e devoluções</Link>
              </li>
              <li>
                <Link href="/info/termos">Termos e condições</Link>
              </li>
              <li>
                <Link href="/info/privacidade">Privacidade</Link>
              </li>
              <li>
                <Link href="/info/contactos">Contactos</Link>
              </li>
              <li>
                <a href="https://www.livroreclamacoes.pt" rel="noopener noreferrer" target="_blank">
                  Livro de Reclamações
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2>Contactos</h2>
            <ul className={styles.contactos}>
              <li>
                <Icone nome="telefone" tamanho={15} /> {EMPRESA.telefone}
              </li>
              <li>
                <Icone nome="email" tamanho={15} /> {EMPRESA.email}
              </li>
              <li>
                <Icone nome="relogio" tamanho={15} /> {EMPRESA.horario}
              </li>
            </ul>
          </div>
        </div>
        <div className={`${styles.interior} ${styles.rodapeFim}`}>
          <span>
            © {new Date().getFullYear()} {EMPRESA.nome} · NIF {EMPRESA.nif}
          </span>
          <span>Preços com IVA incluído.</span>
        </div>
      </footer>
    </div>
  );
}
