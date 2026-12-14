import { YoutubeEmbed, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section">
      <SectionHeading title="Video" label="Kenangan Kami" />
      <div className="border border-(--tpl-line) bg-(--tpl-white) p-2">
        <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" />
      </div>
    </section>
  );
}
