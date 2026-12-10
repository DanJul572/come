import type { StreamingPlatform } from "@come/shared";
import { ArrowUpRight } from "lucide-react";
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
      <ul>
        {data.items.map((stream, index) => (
          <li key={index} className="border-t border-(--tpl-line) py-6 last:border-b">
            <p className="tpl-display text-2xl">{PLATFORM_LABELS[stream.platform]}</p>
            {stream.keterangan ? <p className="mt-1 text-sm text-(--tpl-muted)">{stream.keterangan}</p> : null}
            <a href={stream.url} target="_blank" rel="noopener noreferrer" className="tpl-button mt-4">
              Tonton Siaran
              <ArrowUpRight className="size-3.5" strokeWidth={1.5} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
