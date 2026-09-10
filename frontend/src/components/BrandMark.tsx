import { Infinity as InfinityIcon } from "lucide-react";
import styles from "./BrandMark.module.css";

export function BrandMark() {
  return (
    <span className={styles.brand}>
      <span className={styles.mark} aria-hidden="true">
        <InfinityIcon size={18} strokeWidth={2.6} />
      </span>
      Loop
    </span>
  );
}
