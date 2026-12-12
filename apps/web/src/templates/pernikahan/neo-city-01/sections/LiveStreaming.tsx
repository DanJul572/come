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
    <section className="tpl-section">
      <SectionHeading label="Saksikan Secara Daring" title="Live Streaming" />
      <ul className="space-y-5">
        {data.items.map((stream, index) => (
          <li key={index} className="tpl-card px-6 py-8">
            <p className="tpl-onair mx-auto">On Air</p>
            <p className="tpl-display tpl-title mt-4 text-xl">{PLATFORM_LABELS[stream.platform]}</p>
            {stream.keterangan ? <p className="mt-2 text-sm text-(--tpl-muted)">{stream.keterangan}</p> : null}
            <a href={stream.url} target="_blank" rel="noopener noreferrer" className="tpl-button mt-5">
              Tonton Siaran
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
