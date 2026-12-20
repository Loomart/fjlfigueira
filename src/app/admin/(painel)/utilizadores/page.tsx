import { asc, desc } from "drizzle-orm";
import { Mensagem } from "@/components/Mensagem";
import { obterDb } from "@/db";
import { utilizadores } from "@/db/schema";
import { DESCRICOES_PERFIS, NOMES_PERFIS, PERFIS } from "@/lib/auth/perfis";
import { exigirAcesso } from "@/lib/auth/sessao";
import { eContaDemo } from "@/lib/demo";
import type { Parametros } from "@/lib/formularios";
import { formatarData } from "@/lib/rotulos";
import { guardarUtilizador } from "./acoes";
import { BotaoReporAcesso, FormularioNovoUtilizador } from "./FormulariosAcesso";
import styles from "./utilizadores.module.css";

export default async function Utilizadores({ searchParams }: { searchParams: Parametros }) {
  const admin = await exigirAcesso("utilizadores");
  const parametros = await searchParams;
  const contas = await obterDb()
    .select({
      id: utilizadores.id,
      nome: utilizadores.nome,
      email: utilizadores.email,
      perfil: utilizadores.perfil,
      ativo: utilizadores.ativo,
      criadoEm: utilizadores.criadoEm,
    })
    .from(utilizadores)
    .orderBy(desc(utilizadores.ativo), asc(utilizadores.nome));

  return (
    <>
      <h1>Utilizadores</h1>
      <p className="discreto">
        Quem pode entrar na gestão e o que cada pessoa pode fazer. Cada pessoa tem a sua conta: assim o registo mostra
        quem fez o quê.
      </p>
      <Mensagem parametros={parametros} />

      <section className="caixa">
        <h2>Perfis</h2>
        <ul>
          {PERFIS.map((p) => (
            <li key={p}>
              <strong>{NOMES_PERFIS[p]}:</strong> {DESCRICOES_PERFIS[p]}
            </li>
          ))}
        </ul>
      </section>

      <section className="caixa">
        <h2>Nova conta</h2>
        <p className="discreto">
          A palavra-passe provisória e o código QR da autenticação em dois passos aparecem logo a seguir, uma única vez.
        </p>
        <FormularioNovoUtilizador />
      </section>

      <h2>Contas</h2>
      <div className={styles.contas}>
        {contas.map((c) => {
          const propria = c.id === admin.id;
          const demo = eContaDemo(c.email);
          return (
            <section key={c.id} className={`caixa ${styles.conta}`}>
              <div className={styles.contaTopo}>
                <h3>
                  {c.nome} {propria && <span className="etiqueta">A sua conta</span>}{" "}
                  {!c.ativo && <span className="etiqueta">Desativada</span>}
                </h3>
                <span className="discreto">
                  {c.email} · criada em {formatarData(c.criadoEm)}
                </span>
              </div>
              {demo ? (
                <p className="discreto">
                  {NOMES_PERFIS[c.perfil]}. Conta de exemplo da demonstração: não pode ser alterada.
                </p>
              ) : (
                <>
                  <form action={guardarUtilizador.bind(null, c.id)} className="formulario">
                    <div className="em-linha">
                      <label>
                        Nome
                        <input name="nome" defaultValue={c.nome} required maxLength={100} />
                      </label>
                      <label>
                        Perfil
                        <select name="perfil" defaultValue={c.perfil} disabled={propria}>
                          {PERFIS.map((p) => (
                            <option key={p} value={p}>
                              {NOMES_PERFIS[p]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {/* A própria conta não pode mudar de perfil nem ser desativada: os campos vão escondidos. */}
                    {propria && <input type="hidden" name="perfil" value={c.perfil} />}
                    {propria ? (
                      <input type="hidden" name="ativo" value="on" />
                    ) : (
                      <label className="linha">
                        <input type="checkbox" name="ativo" defaultChecked={c.ativo} /> Conta ativa (pode entrar na
                        gestão)
                      </label>
                    )}
                    <div>
                      <button type="submit">Guardar</button>
                    </div>
                  </form>
                  <BotaoReporAcesso id={c.id} nome={c.nome} />
                </>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
