import { YoutubeEmbed, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Video" title="Our Moment" />
      <div className="tpl-frame mr-3">
        <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" />
      </div>
    </section>
  );
}
