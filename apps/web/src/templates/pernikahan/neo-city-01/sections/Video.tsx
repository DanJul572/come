import { YoutubeEmbed, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Video" title="Our Moment" />
      <div className="tpl-rounded tpl-photo-tile overflow-hidden">
        <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" />
      </div>
    </section>
  );
}
