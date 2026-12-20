import { Mensagem } from "@/components/Mensagem";
import { DESCRICOES_PERFIS, NOMES_PERFIS } from "@/lib/auth/perfis";
import { exigirSessao } from "@/lib/auth/sessao";
import type { Parametros } from "@/lib/formularios";
import { mudarPalavraPasse } from "./acoes";

export default async function Conta({ searchParams }: { searchParams: Parametros }) {
  const admin = await exigirSessao();
  return (
    <>
      <h1>A minha conta</h1>
      <p className="discreto">
        {admin.nome} · {admin.email}
      </p>
      <Mensagem parametros={await searchParams} />
      <section className="caixa">
        <h2>Perfil: {NOMES_PERFIS[admin.perfil]}</h2>
        <p>{DESCRICOES_PERFIS[admin.perfil]}</p>
        <p className="discreto">Para mudar de perfil, fale com um administrador.</p>
      </section>
      <section className="caixa">
        <h2>Mudar a palavra-passe</h2>
        <p className="discreto">
          Se recebeu uma palavra-passe provisória, escolha aqui uma sua. Tem de ter pelo menos 12 caracteres; uma frase
          curta que só a pessoa saiba é uma boa escolha.
        </p>
        <form action={mudarPalavraPasse} className="formulario">
          <label>
            Palavra-passe atual
            <input name="atual" type="password" autoComplete="current-password" required />
          </label>
          <label>
            Palavra-passe nova
            <input name="nova" type="password" autoComplete="new-password" minLength={12} required />
          </label>
          <label>
            Repita a palavra-passe nova
            <input name="repetida" type="password" autoComplete="new-password" minLength={12} required />
          </label>
          <div>
            <button type="submit" className="principal">
              Mudar a palavra-passe
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
