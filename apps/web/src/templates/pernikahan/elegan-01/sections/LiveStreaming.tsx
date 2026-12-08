import type { StreamingPlatform } from "@come/shared";
import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

const PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram Live",
  ZOOM: "Zoom",
  LAINNYA: "Siaran Langsung",
};

export function LiveStreaming({ data }: SectionProps<"pernikahan", "live_streaming">) {
  return (
    <section className="tpl-section tpl-section--tinted">
      <SectionHeading eyebrow="Saksikan Secara Daring" title="Live Streaming" />
      <div className="space-y-4">
        {data.items.map((stream, index) => (
          <div key={index} className="tpl-card">
            <p className="text-lg font-semibold">{PLATFORM_LABELS[stream.platform]}</p>
            {stream.keterangan ? <p className="mt-1 text-(--tpl-muted)">{stream.keterangan}</p> : null}
            <a href={stream.url} target="_blank" rel="noopener noreferrer" className="tpl-button mt-4">
              Tonton Siaran
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
