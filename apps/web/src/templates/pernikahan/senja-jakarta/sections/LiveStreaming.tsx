import type { StreamingPlatform } from "@come/shared";
import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

const PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram Live",
  ZOOM: "Zoom",
  LAINNYA: "Siaran Langsung",
};

/** A plain list, one row per stream, each tagged with a red LIVE sticker. */
export function LiveStreaming({ data }: SectionProps<"pernikahan", "live_streaming">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Saksikan secara daring" title="Live Streaming" />
      <ul className="tpl-rows">
        {data.items.map((stream, index) => (
          <li key={index} className="py-6">
            <p className="tpl-live">Live</p>
            <p className="tpl-display mt-3 text-[1.625rem] leading-none font-bold uppercase">
              {PLATFORM_LABELS[stream.platform]}
            </p>
            {stream.keterangan ? <p className="mt-2 text-sm text-(--tpl-muted)">{stream.keterangan}</p> : null}
            <a href={stream.url} target="_blank" rel="noopener noreferrer" className="tpl-button mt-4">
              Tonton Siaran
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
