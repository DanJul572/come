import { RotateCw } from "lucide-react";
import { Alert } from "./alert";
import { Button } from "./button";

/** Shown when a query failed: the message from the API and a way to try again. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="space-y-3">
      <Alert variant="error">{message}</Alert>
      <Button variant="outline" onClick={onRetry}>
        <RotateCw />
        Coba lagi
      </Button>
    </div>
  );
}
