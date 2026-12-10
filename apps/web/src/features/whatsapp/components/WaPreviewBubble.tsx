/**
 * The message as WhatsApp shows it: a green chat bubble that keeps line breaks
 * (docs/features/10-whatsapp.md §8). *bold* and _italic_ are shown as typed (stage 1).
 * Long links wrap instead of widening the page.
 */
export function WaPreviewBubble({ text }: { text: string }) {
  return (
    <div className="rounded-lg bg-[#efeae2] p-4">
      <p className="ml-auto max-w-[min(100%,28rem)] rounded-lg rounded-tr-none bg-[#d9fdd3] px-3 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap text-[#111b21] shadow-sm">
        {text}
      </p>
    </div>
  );
}
