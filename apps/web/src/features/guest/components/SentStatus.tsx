import { formatDateTime } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/badge";

/** "Sudah dikirim" only means the Kirim button was clicked (docs/features/10-whatsapp.md rule 9). */
export function SentStatus({ sentAt }: { sentAt: string | null }) {
  if (!sentAt) return <Badge variant="outline">Belum dikirim</Badge>;
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <Badge className="border-transparent bg-green-100 text-green-800">Sudah dikirim</Badge>
      <span className="text-xs text-muted-foreground">{formatDateTime(sentAt)}</span>
    </span>
  );
}
