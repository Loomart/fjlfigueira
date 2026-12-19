CREATE TYPE "public"."canal_venda" AS ENUM('online', 'balcao');--> statement-breakpoint
CREATE TYPE "public"."estado_encomenda" AS ENUM('aguarda_orcamento', 'aguarda_pagamento', 'paga', 'pronta_levantamento', 'enviada', 'entregue', 'cancelada');--> statement-breakpoint
CREATE TYPE "public"."estado_pagamento" AS ENUM('pendente', 'pago', 'falhado', 'expirado');--> statement-breakpoint
CREATE TYPE "public"."metodo_pagamento" AS ENUM('cartao', 'mbway', 'multibanco', 'numerario', 'tpa');--> statement-breakpoint
CREATE TYPE "public"."modo_entrega" AS ENUM('levantamento', 'local', 'transportadora');--> statement-breakpoint
CREATE TABLE "encomendas" (
	"id" serial PRIMARY KEY NOT NULL,
	"numero" text NOT NULL,
	"canal" "canal_venda" NOT NULL,
	"estado" "estado_encomenda" NOT NULL,
	"token_acesso" text NOT NULL,
	"nome" text,
	"email" text,
	"telefone" text,
	"nif" text,
	"morada" text,
	"codigo_postal" text,
	"localidade" text,
	"modo_entrega" "modo_entrega",
	"portes_centimos" integer,
	"subtotal_centimos" integer NOT NULL,
	"metodo_pagamento" "metodo_pagamento",
	"paga_em" timestamp with time zone,
	"numero_fatura" text,
	"faturada_em" timestamp with time zone,
	"numero_seguimento" text,
	"notas_cliente" text,
	"notas_internas" text,
	"criado_por" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "encomendas_numero_unique" UNIQUE("numero"),
	CONSTRAINT "encomendas_token_acesso_unique" UNIQUE("token_acesso")
);
--> statement-breakpoint
CREATE TABLE "fotos" (
	"id" serial PRIMARY KEY NOT NULL,
	"artigo_id" integer NOT NULL,
	"ficheiro" text NOT NULL,
	"ordem" integer DEFAULT 0 NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "linhas_encomenda" (
	"id" serial PRIMARY KEY NOT NULL,
	"encomenda_id" integer NOT NULL,
	"artigo_id" integer NOT NULL,
	"codigo" text NOT NULL,
	"nome" text NOT NULL,
	"quantidade" integer NOT NULL,
	"preco_sem_iva_centimos" integer NOT NULL,
	"taxa_iva" integer NOT NULL,
	"preco_com_iva_centimos" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagamentos" (
	"id" serial PRIMARY KEY NOT NULL,
	"encomenda_id" integer NOT NULL,
	"prestador" text NOT NULL,
	"metodo" "metodo_pagamento" NOT NULL,
	"estado" "estado_pagamento" DEFAULT 'pendente' NOT NULL,
	"valor_centimos" integer NOT NULL,
	"referencia_externa" text,
	"dados" jsonb,
	"expira_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registo_alteracoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"utilizador_id" integer,
	"acao" text NOT NULL,
	"detalhe" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessoes" (
	"id" text PRIMARY KEY NOT NULL,
	"utilizador_id" integer NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tentativas_entrada" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"sucesso" boolean NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "utilizadores" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"nome" text NOT NULL,
	"hash_palavra_passe" text NOT NULL,
	"segredo_totp" text NOT NULL,
	"ultimo_passo_totp" integer DEFAULT 0 NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utilizadores_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "zonas_portes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"modo" "modo_entrega" NOT NULL,
	"codigos_postais" text DEFAULT '' NOT NULL,
	"escaloes" jsonb NOT NULL,
	"gratis_a_partir_de_centimos" integer,
	"prazo" text,
	"ativa" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "categorias" ADD COLUMN "exige_orcamento_portes" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "encomendas" ADD CONSTRAINT "encomendas_criado_por_utilizadores_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."utilizadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fotos" ADD CONSTRAINT "fotos_artigo_id_artigos_id_fk" FOREIGN KEY ("artigo_id") REFERENCES "public"."artigos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linhas_encomenda" ADD CONSTRAINT "linhas_encomenda_encomenda_id_encomendas_id_fk" FOREIGN KEY ("encomenda_id") REFERENCES "public"."encomendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "linhas_encomenda" ADD CONSTRAINT "linhas_encomenda_artigo_id_artigos_id_fk" FOREIGN KEY ("artigo_id") REFERENCES "public"."artigos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagamentos" ADD CONSTRAINT "pagamentos_encomenda_id_encomendas_id_fk" FOREIGN KEY ("encomenda_id") REFERENCES "public"."encomendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registo_alteracoes" ADD CONSTRAINT "registo_alteracoes_utilizador_id_utilizadores_id_fk" FOREIGN KEY ("utilizador_id") REFERENCES "public"."utilizadores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_utilizador_id_utilizadores_id_fk" FOREIGN KEY ("utilizador_id") REFERENCES "public"."utilizadores"("id") ON DELETE cascade ON UPDATE no action;