import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Mensagem } from "@/components/Mensagem";
import { obterDb } from "@/db";
import { utilizadores } from "@/db/schema";
import { administradorAtual } from "@/lib/auth/sessao";
import { codigoParaPasso, passoAtual } from "@/lib/auth/totp";
import { EMAIL_ADMIN_DEMO, modoDemo } from "@/lib/demo";
import type { Parametros } from "@/lib/formularios";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { acaoEntrar } from "./acoes";
import styles from "./entrar.module.css";

/** Na demonstração, mostra o código de dois passos da conta genérica (sem app de autenticação). */
async function codigoDemo(): Promise<string | null> {
  if (!modoDemo()) return null;
  const [admin] = await obterDb()
    .select({ segredo: utilizadores.segredoTotp })
    .from(utilizadores)
    .where(eq(utilizadores.email, EMAIL_ADMIN_DEMO))
    .limit(1);
  return admin ? codigoParaPasso(admin.segredo, passoAtual()) : null;
}

export default async function Entrar({ searchParams }: { searchParams: Parametros }) {
  if (await administradorAtual()) redirect("/admin");
  const parametros = await searchParams;
  const codigo = await codigoDemo();
  return (
    <main className={styles.fundo}>
      <div className={styles.cartao}>
        <div className={styles.topo}>
          <Marca compacta />
        </div>
        <h1>Entrar na gestão</h1>
        <p className="discreto">
          Acesso reservado. Precisa do email, da palavra-passe e do código da app de autenticação.
        </p>
        <Mensagem parametros={parametros} />
        {codigo && (
          <div className="caixa-demo">
            <strong>Demonstração.</strong> Email <code>{EMAIL_ADMIN_DEMO}</code>, a palavra-passe definida ao publicar e
            o código <strong>{codigo}</strong> (muda a cada 30 segundos: se falhar, recarregue a página).
          </div>
        )}
        <form action={acaoEntrar} className="formulario">
          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              defaultValue={codigo ? EMAIL_ADMIN_DEMO : undefined}
              required
            />
          </label>
          <label>
            Palavra-passe
            <input name="palavraPasse" type="password" autoComplete="current-password" required />
          </label>
          <label>
            Código de 6 dígitos da app de autenticação
            <input
              name="codigo"
              inputMode="numeric"
              pattern="[0-9 ]{6,7}"
              autoComplete="one-time-code"
              defaultValue={codigo ?? undefined}
              required
            />
          </label>
          <button type="submit" className={`principal ${styles.entrar}`}>
            <Icone nome="cadeado" tamanho={16} /> Entrar
          </button>
        </form>
      </div>
      <p className={styles.rodape}>
        <Link href="/">← Voltar à loja</Link>
      </p>
    </main>
  );
}
