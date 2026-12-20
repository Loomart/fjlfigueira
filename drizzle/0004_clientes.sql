-- Esta migração pode correr numa base de dados onde uma versão anterior dela
-- (0003_clientes, de uma pré-visualização) já foi aplicada: por isso tudo é
-- "se ainda não existir". Pela mesma razão repete, sem efeito se já estiver
-- feita, a 0003_perfis_utilizadores, que o migrador salta nesse caso por ter
-- uma data anterior à da 0003_clientes.
DO $$ BEGIN
	CREATE TYPE "public"."perfil_utilizador" AS ENUM('vendedor', 'gestor', 'administrador');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
--> statement-breakpoint
ALTER TABLE "utilizadores" ADD COLUMN IF NOT EXISTS "perfil" "perfil_utilizador" DEFAULT 'administrador' NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "clientes" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"email" text,
	"telefone" text,
	"nif" text,
	"morada" text,
	"codigo_postal" text,
	"localidade" text,
	"notas" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clientes_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "encomendas" ADD COLUMN IF NOT EXISTS "cliente_id" integer;--> statement-breakpoint
DO $$ BEGIN
	ALTER TABLE "encomendas" ADD CONSTRAINT "encomendas_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
-- Fichas para os clientes que já compraram no site (uma por email, com os dados da encomenda mais recente).
INSERT INTO "clientes" ("nome", "email", "telefone", "nif", "morada", "codigo_postal", "localidade", "criado_em")
SELECT DISTINCT ON (lower(e."email"))
	coalesce(nullif(e."nome", ''), lower(e."email")), lower(e."email"), e."telefone", e."nif", e."morada", e."codigo_postal", e."localidade",
	(SELECT min(e2."criado_em") FROM "encomendas" e2 WHERE lower(e2."email") = lower(e."email"))
FROM "encomendas" e
WHERE e."email" IS NOT NULL AND e."email" <> ''
ORDER BY lower(e."email"), e."criado_em" DESC
ON CONFLICT ("email") DO NOTHING;
--> statement-breakpoint
UPDATE "encomendas" e SET "cliente_id" = c."id" FROM "clientes" c WHERE e."cliente_id" IS NULL AND lower(e."email") = c."email";
--> statement-breakpoint
-- Vendas ao balcão com NIF: uma ficha por NIF que ainda não tenha ficha.
INSERT INTO "clientes" ("nome", "nif", "criado_em")
SELECT DISTINCT ON (e."nif") coalesce(nullif(e."nome", ''), 'Cliente ' || e."nif"), e."nif", e."criado_em"
FROM "encomendas" e
WHERE e."cliente_id" IS NULL AND e."nif" IS NOT NULL AND e."nif" <> ''
	AND NOT EXISTS (SELECT 1 FROM "clientes" c WHERE c."nif" = e."nif")
ORDER BY e."nif", e."criado_em" DESC;
--> statement-breakpoint
UPDATE "encomendas" e SET "cliente_id" = (SELECT min(c."id") FROM "clientes" c WHERE c."nif" = e."nif")
WHERE e."cliente_id" IS NULL AND e."nif" IS NOT NULL AND e."nif" <> '';
