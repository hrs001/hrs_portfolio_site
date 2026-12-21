import { ErrorState } from "@/components/ui/ErrorState";
import { Container } from "@/components/layout/Container";
import styles from "./CmsCacheUnavailable.module.css";

type CmsCacheUnavailableProps = {
  onRetry: () => void;
};

export function CmsCacheUnavailable({ onRetry }: CmsCacheUnavailableProps) {
  return (
    <Container width="wide" className={styles.wrap}>
      <ErrorState
        title="Portfolio content is loading"
        message="The CMS content cache is not ready yet. This usually resolves shortly after the API starts."
        onRetry={onRetry}
      />
    </Container>
  );
}