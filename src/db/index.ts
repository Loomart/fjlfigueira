import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalParaDb = globalThis as unknown as { pool?: Pool };

export function urlBaseDeDados(): string | undefined {
  // POSTGRES_URL: nome usado por algumas integrações de alojamento.
  return process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
}

function criarPool(): Pool {
  const url = urlBaseDeDados();
  if (!url) {
    throw new Error("Falta a variável DATABASE_URL (ver .env.example).");
  }
  return new Pool({ connectionString: url });
}

/** Ligação partilhada à base de dados (reutilizada entre recargas em desenvolvimento). */
export function obterDb() {
  globalParaDb.pool ??= criarPool();
  return drizzle(globalParaDb.pool, { schema });
}

export type Db = ReturnType<typeof obterDb>;
export { schema };
