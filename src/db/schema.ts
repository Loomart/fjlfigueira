import {
  boolean,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/** Árvore de categorias da loja (categoria e subcategoria). */
export const categorias = pgTable("categorias", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  slug: text("slug").notNull().unique(),
  paiId: integer("pai_id").references((): AnyPgColumn => categorias.id),
  ordem: integer("ordem").notNull().default(0),
});

/**
 * Artigos. A aplicação é a base de dados de produtos, preços e stock:
 * a exportação do programa de faturação só serve para a carga inicial.
 */
export const artigos = pgTable("artigos", {
  id: serial("id").primaryKey(),
  /** Código do artigo, igual ao do programa de faturação (para faturar com o mesmo código). */
  codigo: text("codigo").notNull().unique(),
  nome: text("nome").notNull(),
  /** Descrição tal como veio na exportação, guardada para referência. */
  descricaoOriginal: text("descricao_original").notNull(),
  descricao: text("descricao"),
  marca: text("marca"),
  categoriaId: integer("categoria_id").references(() => categorias.id),
  /** Preço sem IVA, em cêntimos, para evitar erros de arredondamento. */
  precoSemIvaCentimos: integer("preco_sem_iva_centimos").notNull(),
  /** Taxa de IVA em percentagem (23, 13, 6 ou 0). */
  taxaIva: integer("taxa_iva").notNull(),
  unidade: text("unidade").notNull().default("UN"),
  codigoBarras: text("codigo_barras"),
  /** Stock atual. É sempre atualizado em conjunto com um movimento de stock. */
  stock: numeric("stock", { precision: 12, scale: 3 }).notNull().default("0"),
  visivelOnline: boolean("visivel_online").notNull().default(true),
  motivoForaDoSite: text("motivo_fora_do_site"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const tipoMovimento = pgEnum("tipo_movimento", [
  "carga_inicial",
  "venda_online",
  "venda_balcao",
  "entrada",
  "acerto",
]);

/** Histórico de todos os movimentos de stock (vendas, entradas e acertos). */
export const movimentosStock = pgTable("movimentos_stock", {
  id: serial("id").primaryKey(),
  artigoId: integer("artigo_id")
    .notNull()
    .references(() => artigos.id),
  tipo: tipoMovimento("tipo").notNull(),
  /** Positivo para entradas, negativo para saídas. */
  quantidade: numeric("quantidade", { precision: 12, scale: 3 }).notNull(),
  referencia: text("referencia"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});
