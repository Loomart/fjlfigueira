import { inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { Mensagem } from "@/components/Mensagem";
import { obterDb } from "@/db";
import { utilizadores } from "@/db/schema";
import { administradorAtual } from "@/lib/auth/sessao";
import { codigoParaPasso, passoAtual } from "@/lib/auth/totp";
import { EMAIL_ADMIN_DEMO, EMAIL_VENDEDOR_DEMO, modoDemo } from "@/lib/demo";
import type { Parametros } from "@/lib/formularios";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { Marca } from "@/components/Marca";
import { acaoEntrar } from "./acoes";
import styles from "./entrar.module.css";

/** Na demonstração, mostra os códigos de dois passos das contas genéricas (sem app de autenticação). */
async function codigosDemo(): Promise<Map<string, string> | null> {
  if (!modoDemo()) return null;
  const contas = await obterDb()
    .select({ email: utilizadores.email, segredo: utilizadores.segredoTotp })
    .from(utilizadores)
    .where(inArray(utilizadores.email, [EMAIL_ADMIN_DEMO, EMAIL_VENDEDOR_DEMO]));
  if (contas.length === 0) return null;
  return new Map(contas.map((c) => [c.email, codigoParaPasso(c.segredo, passoAtual())]));
}

export default async function Entrar({ searchParams }: { searchParams: Parametros }) {
  if (await administradorAtual()) redirect("/admin");
  const parametros = await searchParams;
  const codigos = await codigosDemo();
  const codigo = codigos?.get(EMAIL_ADMIN_DEMO) ?? null;
  const codigoVendedor = codigos?.get(EMAIL_VENDEDOR_DEMO) ?? null;
  return (
    <main className={styles.fundo}>
      <div className={styles.cartao}>
        <div className={styles.topo}>
          <Marca />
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
            {codigoVendedor && (
              <>
                {" "}
                Para ver a gestão como um vendedor (só vendas), use <code>{EMAIL_VENDEDOR_DEMO}</code>, a mesma
                palavra-passe e o código <strong>{codigoVendedor}</strong>.
              </>
            )}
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
