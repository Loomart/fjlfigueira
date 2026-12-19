import Link from "next/link";
import { exigirAdministrador } from "@/lib/auth/sessao";
import { acaoSair } from "./acoes";
import styles from "./painel.module.css";

const LIGACOES = [
  ["/admin", "Início"],
  ["/admin/balcao", "Balcão"],
  ["/admin/por-faturar", "Por faturar"],
  ["/admin/encomendas", "Encomendas"],
  ["/admin/artigos", "Artigos e stock"],
  ["/admin/categorias", "Categorias"],
  ["/admin/portes", "Portes"],
  ["/admin/registo", "Registo"],
] as const;

/**
 * Painel de administração. Cada página e cada ação voltam a verificar a
 * sessão: este layout não chega, porque as ações podem ser chamadas diretamente.
 */
export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const admin = await exigirAdministrador();
  return (
    <div className={styles.painel}>
      <nav className={styles.menu} aria-label="Administração">
        <p className={styles.titulo}>Administração</p>
        <ul>
          {LIGACOES.map(([href, texto]) => (
            <li key={href}>
              <Link href={href}>{texto}</Link>
            </li>
          ))}
        </ul>
        <p className={styles.utilizador}>{admin.nome}</p>
        <form action={acaoSair}>
          <button type="submit">Sair</button>
        </form>
        <p>
          <Link href="/">Ver a loja</Link>
        </p>
      </nav>
      <main className={styles.conteudo}>{children}</main>
    </div>
  );
}
