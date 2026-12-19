import { primeiro } from "@/lib/formularios";

/** Mostra a mensagem de sucesso ou de erro que uma ação deixou no endereço. */
export function Mensagem({ parametros }: { parametros: { [chave: string]: string | string[] | undefined } }) {
  const ok = primeiro(parametros.ok);
  const erro = primeiro(parametros.erro);
  if (erro) {
    return (
      <p className="mensagem erro" role="alert">
        {erro}
      </p>
    );
  }
  if (ok) {
    return (
      <p className="mensagem ok" role="status">
        {ok}
      </p>
    );
  }
  return null;
}
