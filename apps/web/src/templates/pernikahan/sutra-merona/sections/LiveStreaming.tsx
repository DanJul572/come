import type { StreamingPlatform } from "@come/shared";
import type { SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

const PLATFORM_LABELS: Record<StreamingPlatform, string> = {
  YOUTUBE: "YouTube",
  INSTAGRAM: "Instagram Live",
  ZOOM: "Zoom",
  LAINNYA: "Siaran Langsung",
};

/** One row per stream: the platform and note on the left, the button on the right. */
export function LiveStreaming({ data }: SectionProps<"pernikahan", "live_streaming">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Siaran Langsung" label="Saksikan Secara Daring" />
      <ul className="border-t border-(--tpl-line) text-left">
        {data.items.map((stream, index) => (
          <li key={index} className="flex items-center justify-between gap-4 border-b border-(--tpl-line) py-5">
            <div className="min-w-0">
              <p className="text-lg font-medium">{PLATFORM_LABELS[stream.platform]}</p>
              {stream.keterangan ? <p className="text-sm text-(--tpl-muted)">{stream.keterangan}</p> : null}
            </div>
            <a
              href={stream.url}
              target="_blank"
              rel="noopener noreferrer"
              className="tpl-button shrink-0 px-4 text-[0.75rem]"
            >
              Tonton
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
