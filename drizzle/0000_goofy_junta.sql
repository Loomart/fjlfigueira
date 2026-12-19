CREATE TYPE "public"."tipo_movimento" AS ENUM('carga_inicial', 'venda_online', 'venda_balcao', 'entrada', 'acerto');--> statement-breakpoint
CREATE TABLE "artigos" (
	"id" serial PRIMARY KEY NOT NULL,
	"codigo" text NOT NULL,
	"nome" text NOT NULL,
	"descricao_original" text NOT NULL,
	"descricao" text,
	"marca" text,
	"categoria_id" integer,
	"preco_sem_iva_centimos" integer NOT NULL,
	"taxa_iva" integer NOT NULL,
	"unidade" text DEFAULT 'UN' NOT NULL,
	"codigo_barras" text,
	"stock" numeric(12, 3) DEFAULT '0' NOT NULL,
	"visivel_online" boolean DEFAULT true NOT NULL,
	"motivo_fora_do_site" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "artigos_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "categorias" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"slug" text NOT NULL,
	"pai_id" integer,
	"ordem" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "categorias_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "movimentos_stock" (
	"id" serial PRIMARY KEY NOT NULL,
	"artigo_id" integer NOT NULL,
	"tipo" "tipo_movimento" NOT NULL,
	"quantidade" numeric(12, 3) NOT NULL,
	"referencia" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "artigos" ADD CONSTRAINT "artigos_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categorias" ADD CONSTRAINT "categorias_pai_id_categorias_id_fk" FOREIGN KEY ("pai_id") REFERENCES "public"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movimentos_stock" ADD CONSTRAINT "movimentos_stock_artigo_id_artigos_id_fk" FOREIGN KEY ("artigo_id") REFERENCES "public"."artigos"("id") ON DELETE no action ON UPDATE no action;