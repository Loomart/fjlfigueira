import { EMPRESA } from "@/lib/empresa";
import styles from "./Marca.module.css";

/**
 * Marca da loja: símbolo (quadrilátero âmbar inclinado, como no logótipo) com
 * a inicial do nome comercial, o nome e o slogan. Os textos vêm de EMPRESA_*.
 */
export function Marca({ claro = false, compacta = false }: { claro?: boolean; compacta?: boolean }) {
  const inicial = EMPRESA.marca.trim().charAt(0).toUpperCase() || "L";
  return (
    <span className={`${styles.marca} ${claro ? styles.claro : ""}`}>
      <svg className={styles.simbolo} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <path d="M13 2 37 6 30 38 4 32Z" fill="var(--realce)" />
        <text x="20.5" y="27.5" textAnchor="middle" fontSize="20" fontWeight="800" fontStyle="italic" fill="var(--marca)">
          {inicial}
        </text>
      </svg>
      <span className={styles.textos}>
        <span className={styles.nome}>{EMPRESA.marca}</span>
        {compacta ? null : <span className={styles.slogan}>{EMPRESA.slogan}</span>}
      </span>
    </span>
  );
}
