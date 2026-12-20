/**
 * Prepara a base de dados antes de compilar (usado ao publicar, ver vercel.json):
 * 1. aplica as migrações em falta;
 * 2. em modo demonstração (LOJA_DEMO=1), e só se a loja ainda não tiver artigos,
 *    carrega os artigos fictícios de dados-exemplo/, as zonas de portes e marca
 *    as categorias de mobiliário com orçamento de portes;
 * 3. em modo demonstração, cria (ou atualiza) as contas admin@exemplo.pt
 *    (administrador) e vendedor@exemplo.pt (vendedor) com a palavra-passe de
 *    ADMIN_PALAVRA_PASSE.
 *
 * Uso: npm run db:preparar
 */
import { readFileSync } from "node:fs";
import { count, eq, isNull, like, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "@/db/schema";
import { urlBaseDeDados } from "@/db";
import { criarHash, palavraPasseValida } from "@/lib/auth/palavra-passe";
import { gerarSegredo } from "@/lib/auth/totp";
import { EMAIL_ADMIN_DEMO, EMAIL_VENDEDOR_DEMO, modoDemo } from "@/lib/demo";
import { lerCuradoria } from "@/lib/importacao/curadoria";
import { lerExportacao } from "@/lib/importacao/facturama";
import { importarArtigos } from "@/lib/importacao/importar";

async function main() {
  // Para as migrações, a ligação direta (sem pooler) é a mais segura, quando existe.
  const url = process.env.DATABASE_URL_UNPOOLED ?? urlBaseDeDados();
  if (!url) {
    console.error("Falta a variável DATABASE_URL: ligue uma base de dados PostgreSQL ao projeto (ver README).");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  const db = drizzle(pool, { schema });

  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Base de dados: migrações aplicadas.");

  if (modoDemo()) {
    await carregarDemonstracao(db);
    await contaDemonstracao(db);
  }
  await pool.end();
}

type Db = ReturnType<typeof drizzle<typeof schema>>;

async function carregarDemonstracao(db: Db) {
  const [{ total }] = await db.select({ total: count() }).from(schema.artigos);
  if (total > 0) {
    console.log(`Demonstração: a loja já tem ${total} artigos, nada a carregar.`);
    return;
  }
  const { artigos, erros } = lerExportacao(readFileSync("dados-exemplo/demo-exportacao.csv", "utf-8"));
  if (erros.length) console.warn(`Demonstração: ${erros.length} linhas com erro na lista de exemplo.`);
  const curadoria = lerCuradoria(readFileSync("dados-exemplo/demo-curadoria.csv", "utf-8"));
  const relatorio = await importarArtigos(db, artigos, curadoria);
  console.log(`Demonstração: ${relatorio.novos} artigos e ${relatorio.categoriasCriadas} categorias carregados.`);

  await db
    .update(schema.categorias)
    .set({ exigeOrcamentoPortes: true })
    .where(and(isNull(schema.categorias.paiId), like(schema.categorias.nome, "Mobiliário%")));

  const [{ zonas }] = await db.select({ zonas: count() }).from(schema.zonasPortes);
  if (zonas === 0) {
    await db.insert(schema.zonasPortes).values([
      {
        nome: "Entrega local (carrinha da loja)",
        modo: "local",
        codigosPostais: "1000-1999",
        escaloes: [{ ateCentimos: null, precoCentimos: 300 }],
        gratisAPartirDeCentimos: 5000,
        prazo: "1 a 2 dias úteis",
      },
      {
        nome: "Transportadora (Continente)",
        modo: "transportadora",
        codigosPostais: "",
        escaloes: [
          { ateCentimos: 5000, precoCentimos: 590 },
          { ateCentimos: null, precoCentimos: 790 },
        ],
        gratisAPartirDeCentimos: 15000,
        prazo: "2 a 4 dias úteis",
      },
    ]);
    console.log("Demonstração: zonas de portes criadas.");
  }
}

async function contaDemonstracao(db: Db) {
  const palavraPasse = process.env.ADMIN_PALAVRA_PASSE;
  if (!palavraPasse) {
    console.warn("Demonstração: sem ADMIN_PALAVRA_PASSE, não foi criada a conta do painel.");
    return;
  }
  const problema = palavraPasseValida(palavraPasse);
  if (problema) {
    console.error(`Demonstração: ADMIN_PALAVRA_PASSE recusada. ${problema}`);
    process.exit(1);
  }
  const hashPalavraPasse = await criarHash(palavraPasse);
  const contas = [
    { email: EMAIL_ADMIN_DEMO, nome: "Administrador (demonstração)", perfil: "administrador" as const },
    { email: EMAIL_VENDEDOR_DEMO, nome: "Vendedor (demonstração)", perfil: "vendedor" as const },
  ];
  for (const conta of contas) {
    const [existente] = await db
      .select({ id: schema.utilizadores.id })
      .from(schema.utilizadores)
      .where(eq(schema.utilizadores.email, conta.email));
    if (existente) {
      await db
        .update(schema.utilizadores)
        .set({ hashPalavraPasse, ativo: true, perfil: conta.perfil })
        .where(eq(schema.utilizadores.id, existente.id));
    } else {
      await db.insert(schema.utilizadores).values({
        ...conta,
        hashPalavraPasse,
        segredoTotp: gerarSegredo(),
        ultimoPassoTotp: 0,
        ativo: true,
      });
    }
  }
  console.log(`Demonstração: contas do painel ${contas.map((c) => c.email).join(" e ")} prontas.`);
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
