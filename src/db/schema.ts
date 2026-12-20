import {
  boolean,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  customType,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/** Árvore de categorias da loja (categoria e subcategoria). */
export const categorias = pgTable("categorias", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  slug: text("slug").notNull().unique(),
  paiId: integer("pai_id").references((): AnyPgColumn => categorias.id),
  ordem: integer("ordem").notNull().default(0),
  /** Artigos desta categoria (ex.: mobiliário) pedem orçamento de portes em vez de pagar logo. */
  exigeOrcamentoPortes: boolean("exige_orcamento_portes").notNull().default(false),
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

/** Fotos dos artigos. Sem fotos, o site mostra uma imagem genérica. */
export const fotos = pgTable("fotos", {
  id: serial("id").primaryKey(),
  artigoId: integer("artigo_id")
    .notNull()
    .references(() => artigos.id, { onDelete: "cascade" }),
  /** Nome do ficheiro no armazenamento de imagens. */
  ficheiro: text("ficheiro").notNull(),
  ordem: integer("ordem").notNull().default(0),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Conteúdo das fotos, quando ficam guardadas na base de dados em vez de numa
 * pasta do servidor (alojamentos sem disco persistente, ver ARMAZENAMENTO_FOTOS).
 */
export const imagens = pgTable("imagens", {
  nome: text("nome").primaryKey(),
  tipo: text("tipo").notNull(),
  dados: bytea("dados").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Administração ----------

/** Perfis de acesso à gestão (ver src/lib/auth/perfis.ts). */
export const perfilUtilizador = pgEnum("perfil_utilizador", ["vendedor", "gestor", "administrador"]);

export const utilizadores = pgTable("utilizadores", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  nome: text("nome").notNull(),
  hashPalavraPasse: text("hash_palavra_passe").notNull(),
  /** Segredo da autenticação em dois passos (TOTP), em base32. */
  segredoTotp: text("segredo_totp").notNull(),
  /** Último passo TOTP aceite, para o mesmo código não servir duas vezes. */
  ultimoPassoTotp: integer("ultimo_passo_totp").notNull().default(0),
  ativo: boolean("ativo").notNull().default(true),
  /** As contas que já existiam ficam administradoras. */
  perfil: perfilUtilizador("perfil").notNull().default("administrador"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const sessoes = pgTable("sessoes", {
  /** Hash SHA-256 do token guardado no cookie (o token em si nunca é guardado). */
  id: text("id").primaryKey(),
  utilizadorId: integer("utilizador_id")
    .notNull()
    .references(() => utilizadores.id, { onDelete: "cascade" }),
  expiraEm: timestamp("expira_em", { withTimezone: true }).notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const tentativasEntrada = pgTable("tentativas_entrada", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  sucesso: boolean("sucesso").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

/** Registo de quem alterou o quê e quando. */
export const registoAlteracoes = pgTable("registo_alteracoes", {
  id: serial("id").primaryKey(),
  utilizadorId: integer("utilizador_id").references(() => utilizadores.id),
  acao: text("acao").notNull(),
  detalhe: text("detalhe"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Portes ----------

export const modoEntrega = pgEnum("modo_entrega", ["levantamento", "local", "transportadora"]);

/**
 * Zona de portes. Para a entrega local, a zona é uma lista de intervalos de
 * códigos postais (4 primeiros dígitos). Para a transportadora, a zona é o
 * Continente; Açores e Madeira pedem sempre orçamento.
 */
export const zonasPortes = pgTable("zonas_portes", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  modo: modoEntrega("modo").notNull(),
  /** Intervalos de códigos postais, ex.: "1000-1999, 2700". Vazio = todo o Continente. */
  codigosPostais: text("codigos_postais").notNull().default(""),
  /** Escalões por valor da encomenda (com IVA): [{ ateCentimos: number | null, precoCentimos: number }]. */
  escaloes: jsonb("escaloes").$type<{ ateCentimos: number | null; precoCentimos: number }[]>().notNull(),
  gratisAPartirDeCentimos: integer("gratis_a_partir_de_centimos"),
  prazo: text("prazo"),
  ativa: boolean("ativa").notNull().default(true),
});

// ---------- Clientes ----------

/**
 * Ficha de cliente. Não é uma conta para entrar no site: guarda os dados de
 * contacto e a morada, para a loja os poder corrigir e reutilizar. As compras
 * no site ligam-se à ficha pelo email; as do balcão, pelo NIF.
 */
export const clientes = pgTable("clientes", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull(),
  /** Sempre em minúsculas. Único quando existe. */
  email: text("email").unique(),
  telefone: text("telefone"),
  nif: text("nif"),
  morada: text("morada"),
  codigoPostal: text("codigo_postal"),
  localidade: text("localidade"),
  notas: text("notas"),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Vendas (online e balcão) ----------

export const canalVenda = pgEnum("canal_venda", ["online", "balcao"]);

export const estadoEncomenda = pgEnum("estado_encomenda", [
  "aguarda_orcamento",
  "aguarda_pagamento",
  "paga",
  "pronta_levantamento",
  "enviada",
  "entregue",
  "cancelada",
]);

export const metodoPagamento = pgEnum("metodo_pagamento", [
  "cartao",
  "mbway",
  "multibanco",
  "numerario",
  "tpa",
]);

export const encomendas = pgTable("encomendas", {
  id: serial("id").primaryKey(),
  numero: text("numero").notNull().unique(),
  canal: canalVenda("canal").notNull(),
  estado: estadoEncomenda("estado").notNull(),
  /** Token secreto para o cliente ver a encomenda sem conta. */
  tokenAcesso: text("token_acesso").notNull().unique(),
  /** Ficha do cliente. Os dados abaixo são os desta encomenda (a ficha pode mudar depois). */
  clienteId: integer("cliente_id").references(() => clientes.id, { onDelete: "set null" }),
  nome: text("nome"),
  email: text("email"),
  telefone: text("telefone"),
  nif: text("nif"),
  morada: text("morada"),
  codigoPostal: text("codigo_postal"),
  localidade: text("localidade"),
  modoEntrega: modoEntrega("modo_entrega"),
  /** null enquanto os portes estão por orçamentar. */
  portesCentimos: integer("portes_centimos"),
  subtotalCentimos: integer("subtotal_centimos").notNull(),
  metodoPagamento: metodoPagamento("metodo_pagamento"),
  pagaEm: timestamp("paga_em", { withTimezone: true }),
  numeroFatura: text("numero_fatura"),
  faturadaEm: timestamp("faturada_em", { withTimezone: true }),
  numeroSeguimento: text("numero_seguimento"),
  notasCliente: text("notas_cliente"),
  notasInternas: text("notas_internas"),
  criadoPor: integer("criado_por").references(() => utilizadores.id),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});

export const linhasEncomenda = pgTable("linhas_encomenda", {
  id: serial("id").primaryKey(),
  encomendaId: integer("encomenda_id")
    .notNull()
    .references(() => encomendas.id, { onDelete: "cascade" }),
  artigoId: integer("artigo_id")
    .notNull()
    .references(() => artigos.id),
  codigo: text("codigo").notNull(),
  nome: text("nome").notNull(),
  quantidade: integer("quantidade").notNull(),
  precoSemIvaCentimos: integer("preco_sem_iva_centimos").notNull(),
  taxaIva: integer("taxa_iva").notNull(),
  /** Preço unitário com IVA, tal como o cliente o viu. */
  precoComIvaCentimos: integer("preco_com_iva_centimos").notNull(),
});

export const estadoPagamento = pgEnum("estado_pagamento", ["pendente", "pago", "falhado", "expirado"]);

export const pagamentos = pgTable("pagamentos", {
  id: serial("id").primaryKey(),
  encomendaId: integer("encomenda_id")
    .notNull()
    .references(() => encomendas.id, { onDelete: "cascade" }),
  prestador: text("prestador").notNull(),
  metodo: metodoPagamento("metodo").notNull(),
  estado: estadoPagamento("estado").notNull().default("pendente"),
  valorCentimos: integer("valor_centimos").notNull(),
  referenciaExterna: text("referencia_externa"),
  /** Dados para o cliente pagar (ex.: entidade e referência Multibanco). */
  dados: jsonb("dados").$type<Record<string, string>>(),
  expiraEm: timestamp("expira_em", { withTimezone: true }),
  criadoEm: timestamp("criado_em", { withTimezone: true }).notNull().defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true }).notNull().defaultNow(),
});
