import { EMPRESA } from "@/lib/empresa";
import styles from "./Marca.module.css";

/**
 * Logótipo da loja (public/logotipo.svg, completo, e public/logotipo-nome.svg,
 * só o nome), sem fundo. Num fundo escuro leva um contorno claro suave para se ler bem.
 * `paraFundoEscuro` usa public/logotipo-escuro.svg, com o nome em creme em vez de bordeaux.
 */
export function Marca({
  variante = "completo",
  sobreEscuro = false,
  paraFundoEscuro = false,
  className,
}: {
  variante?: "completo" | "nome";
  sobreEscuro?: boolean;
  paraFundoEscuro?: boolean;
  className?: string;
}) {
  const ficheiro = paraFundoEscuro
    ? "/logotipo-escuro.svg"
    : variante === "nome"
      ? "/logotipo-nome.svg"
      : "/logotipo.svg";
  return (
    <span className={`${styles.marca} ${sobreEscuro ? styles.sobreEscuro : ""} ${className ?? ""}`}>
      {/* SVG estático: o componente Image do Next não traz vantagem aqui. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={variante === "nome" && !paraFundoEscuro ? styles.nome : styles.completo}
        src={ficheiro}
        alt={EMPRESA.marca}
      />
    </span>
  );
}
