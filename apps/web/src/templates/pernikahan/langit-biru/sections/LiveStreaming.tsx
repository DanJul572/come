import type { StreamingPlatform } from "@come/shared";
import type { SectionProps } from "@/templates/_core";

const PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram Live",
  ZOOM: "Zoom",
  LAINNYA: "Siaran Langsung",
};

/** A plain list: platform at the left, link at the right. */
export function LiveStreaming({ data }: SectionProps<"pernikahan", "live_streaming">) {
  return (
    <section className="tpl-section tpl-section--haze">
      <h2 className="tpl-display tpl-title">Live Streaming</h2>
      <p className="mt-4 text-(--tpl-muted)">Saksikan acara kami secara daring.</p>
      <ul className="mt-10 border-b border-(--tpl-line)">
        {data.items.map((stream, index) => (
          <li key={index} className="flex items-center justify-between gap-5 border-t border-(--tpl-line) py-4">
            <div className="min-w-0">
              <p className="font-semibold">{PLATFORM_LABELS[stream.platform]}</p>
              {stream.keterangan ? <p className="tpl-label break-words">{stream.keterangan}</p> : null}
            </div>
            <a href={stream.url} target="_blank" rel="noopener noreferrer" className="tpl-link shrink-0">
              Tonton
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
