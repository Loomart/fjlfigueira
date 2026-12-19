import { redirect } from "next/navigation";
import { Mensagem } from "@/components/Mensagem";
import { administradorAtual } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { acaoEntrar } from "./acoes";

export default async function Entrar({ searchParams }: { searchParams: Parametros }) {
  if (await administradorAtual()) redirect("/admin");
  const parametros = await searchParams;
  return (
    <main className="contentor" style={{ maxWidth: 420 }}>
      <h1>Administração</h1>
      <p className="discreto">Entrada reservada. Precisa do email, da palavra-passe e do código da app de autenticação.</p>
      <Mensagem parametros={parametros} />
      <form action={acaoEntrar} className="formulario">
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Palavra-passe
          <input name="palavraPasse" type="password" autoComplete="current-password" required />
        </label>
        <label>
          Código de 6 dígitos da app de autenticação
          <input name="codigo" inputMode="numeric" pattern="[0-9 ]{6,7}" autoComplete="one-time-code" required />
        </label>
        <button type="submit" className="principal">
          Entrar
        </button>
      </form>
    </main>
  );
}
