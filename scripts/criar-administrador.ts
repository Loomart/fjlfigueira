/**
 * Cria (ou repõe) uma conta de administração com autenticação em dois passos.
 *
 * Uso:
 *   npm run admin:criar -- <email> "<nome>"
 *
 * A palavra-passe é pedida pela variável ADMIN_PALAVRA_PASSE (para não ficar
 * no histórico da linha de comandos). No fim mostra o segredo e o endereço
 * otpauth:// para adicionar na app de autenticação do telemóvel.
 *
 * Serve para criar a primeira conta. As seguintes (vendedores, gestores)
 * criam-se no painel, em Utilizadores.
 */
import { eq } from "drizzle-orm";
import { obterDb } from "@/db";
import { utilizadores } from "@/db/schema";
import { criarHash, palavraPasseValida } from "@/lib/auth/palavra-passe";
import { gerarSegredo, uriOtpauth } from "@/lib/auth/totp";

async function main() {
  const [email, nome] = process.argv.slice(2);
  const palavraPasse = process.env.ADMIN_PALAVRA_PASSE ?? "";
  if (!email || !nome) {
    console.error('Uso: ADMIN_PALAVRA_PASSE=... npm run admin:criar -- <email> "<nome>"');
    process.exit(1);
  }
  const problema = palavraPasseValida(palavraPasse);
  if (problema) {
    console.error(problema);
    process.exit(1);
  }

  const db = obterDb();
  const segredo = gerarSegredo();
  const valores = {
    email: email.trim().toLowerCase(),
    nome,
    hashPalavraPasse: await criarHash(palavraPasse),
    segredoTotp: segredo,
    ultimoPassoTotp: 0,
    ativo: true,
    perfil: "administrador" as const,
  };
  const [existente] = await db.select({ id: utilizadores.id }).from(utilizadores).where(eq(utilizadores.email, valores.email));
  if (existente) {
    await db.update(utilizadores).set(valores).where(eq(utilizadores.id, existente.id));
    console.log("Conta reposta (nova palavra-passe e novo segredo de dois passos).");
  } else {
    await db.insert(utilizadores).values(valores);
    console.log("Conta criada.");
  }
  console.log(`\nAdicione na app de autenticação (Google Authenticator, Microsoft Authenticator, etc.):`);
  console.log(`  Segredo: ${segredo}`);
  console.log(`  Endereço: ${uriOtpauth(segredo, valores.email)}`);
  process.exit(0);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
