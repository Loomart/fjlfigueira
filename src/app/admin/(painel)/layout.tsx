import Link from "next/link";
import { cookies } from "next/headers";
import { Icone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { NOMES_PERFIS } from "@/lib/auth/perfis";
import { exigirSessao } from "@/lib/auth/sessao";
import { acaoSair } from "./acoes";
import { GuiaGestao } from "./GuiaGestao";
import { MenuPainel } from "./MenuPainel";
import { SeletorTema } from "./SeletorTema";
import { COOKIE_TEMA, lerTema } from "./tema";
import styles from "./painel.module.css";

/**
 * Painel de administração. Cada página e cada ação voltam a verificar a
 * sessão: este layout não chega, porque as ações podem ser chamadas diretamente.
 */
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const admin = await exigirSessao();
  const tema = lerTema((await cookies()).get(COOKIE_TEMA)?.value);
  const iniciais = admin.nome
    .replace(/[^\p{L}\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div className={styles.painel} data-tema={tema}>
      <aside className={styles.lateral}>
        <Link href="/admin" className={styles.marca}>
          <Marca className={styles.logoClaro} />
          <Marca paraFundoEscuro className={styles.logoEscuro} />
          <span className={styles.marcaSub}>Gestão</span>
        </Link>
        <nav className={styles.menu} aria-label="Administração">
          <MenuPainel perfil={admin.perfil} />
        </nav>
        <div className={styles.fundoLateral}>
          <SeletorTema inicial={tema} />
          <GuiaGestao perfil={admin.perfil} classeBotao={styles.verLoja} />
          <Link href="/" className={styles.verLoja} target="_blank" data-guia="ver-loja">
            <Icone nome="externo" tamanho={16} /> Ver a loja
          </Link>
          <div className={styles.utilizador}>
            <span className={styles.avatar} aria-hidden="true">
              {iniciais || <Icone nome="utilizador" tamanho={16} />}
            </span>
            <Link
              href="/admin/conta"
              className={styles.utilizadorNome}
              title="A minha conta: mudar a palavra-passe"
              data-guia="conta"
            >
              {admin.nome}
              <span className={styles.utilizadorPerfil}>{NOMES_PERFIS[admin.perfil]}</span>
            </Link>
            <form action={acaoSair} data-guia="sair">
              <button type="submit" className={styles.sair} title="Sair" aria-label="Sair">
                <Icone nome="sair" tamanho={18} />
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className={styles.conteudo}>
        <div className={styles.conteudoInterior}>{children}</div>
      </main>
    </div>
  );
}
