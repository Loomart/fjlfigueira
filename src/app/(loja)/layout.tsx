import Link from "next/link";
import { obterDb, urlBaseDeDados } from "@/db";
import { Icone, iconeCategoria } from "@/components/Icone";
import { CORES_TOM, tomCategoria } from "@/lib/tons";
import { Marca } from "@/components/Marca";
import { BotaoAbrirGuia } from "@/components/guia/Guia";
import { GuiaLoja } from "./GuiaLoja";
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
      <header className={styles.topo}>
        <div className={styles.barraPrincipal}>
          <Link href="/" className={styles.ligacaoMarca} aria-label={`${EMPRESA.marca}: página inicial`}>
            <Marca />
          </Link>

          <Link href="/info/envios-e-devolucoes" className={`${styles.zona} ${styles.soLargo}`}>
            <Icone nome="camiao" tamanho={20} />
            <span>
              <small>Envio para</small>
              <strong>todo o país</strong>
            </span>
          </Link>

          <form action="/" className={styles.pesquisa} role="search" data-guia="pesquisa">
            <select name="categoria" aria-label="Procurar em" className={styles.pesquisaCategoria} defaultValue="">
              <option value="">Todas</option>
              {principais.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nome}
                </option>
              ))}
            </select>
            <input
              name="q"
              type="search"
              placeholder="Procurar artigos, marcas ou referências"
              aria-label="Procurar artigos"
            />
            <button type="submit" aria-label="Procurar">
              <Icone nome="procurar" tamanho={20} />
            </button>
          </form>

          <Link href="/info/contactos" className={`${styles.zona} ${styles.soLargo}`}>
            <span>
              <small>Apoio ao cliente</small>
              <strong>Contactos</strong>
            </span>
          </Link>

          <Link href="/carrinho" className={styles.carrinho} data-guia="carrinho">
            <span className={styles.carrinhoIcone}>
              <Icone nome="carrinho" tamanho={30} />
              <span className={styles.contador}>{unidades}</span>
            </span>
            <strong className={styles.soLargo}>Carrinho</strong>
          </Link>
        </div>

        <nav className={styles.barraCategorias} aria-label="Categorias">
          <ul data-guia="categorias">
            <li>
              <Link href="/?todos=1" className={styles.todas}>
                <Icone nome="lista" tamanho={18} /> Todos os artigos
              </Link>
            </li>
            {principais.map((c) => (
              <li key={c.slug}>
                <Link href={`/?categoria=${c.slug}`}>
                  <span className={styles.iconeMenu} style={{ color: CORES_TOM[tomCategoria(c.slug)].cor }}>
                    <Icone nome={iconeCategoria(c.slug)} tamanho={17} />
                  </span>
                  {c.nome}
                </Link>
              </li>
            ))}
          </ul>
          <GuiaLoja classeBotao={styles.botaoGuia} />
          <span className={`${styles.avisoBarra} ${styles.soLargo}`}>
            Levantamento grátis na loja · Pague com MB WAY
          </span>
        </nav>
      </header>

      <div className={styles.corpo}>{children}</div>

      <footer className={styles.rodape}>
        <a href="#" className={styles.voltarTopo}>
          Voltar ao início
        </a>
        <div className={styles.rodapeColunas}>
          <div>
            <h2>Comprar</h2>
            <ul>
              {principais.map((c) => (
                <li key={c.slug}>
                  <Link href={`/?categoria=${c.slug}`}>{c.nome}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Encomendas</h2>
            <ul>
              <li>
                <Link href="/carrinho">O meu carrinho</Link>
              </li>
              <li>
                <BotaoAbrirGuia id="loja" rotulo="Como comprar (guia)" className={styles.ligacaoRodape} />
              </li>
              <li>
                <Link href="/info/envios-e-devolucoes">Envios e devoluções</Link>
              </li>
              <li>Pagamento com MB WAY, cartão ou Multibanco</li>
              <li>Levantamento grátis na loja</li>
            </ul>
          </div>
          <div>
            <h2>Informação</h2>
            <ul>
              <li>
                <Link href="/info/termos">Termos e condições</Link>
              </li>
              <li>
                <Link href="/info/privacidade">Privacidade</Link>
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
        <div className={styles.rodapeFim}>
          <span>
            © {new Date().getFullYear()} {EMPRESA.nome} · NIF {EMPRESA.nif} · Preços com IVA incluído
          </span>
        </div>
      </footer>
    </div>
  );
}
