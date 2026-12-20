import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      message="The page you requested does not exist or may have moved."
      action={
        <Link to="/">
          <Button variant="secondary">Return to portfolio</Button>
        </Link>
      }
    />
  );
}