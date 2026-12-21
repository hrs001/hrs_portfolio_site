import { Skeleton } from "@/components/ui/Skeleton";
import { Container } from "@/components/layout/Container";
import styles from "./CmsSectionLoading.module.css";

export function CmsSectionLoading() {
  return (
    <Container width="wide" className={styles.wrap}>
      <Skeleton className={styles.lineLg} />
      <Skeleton className={styles.lineMd} />
      <Skeleton className={styles.lineSm} />
    </Container>
  );
}