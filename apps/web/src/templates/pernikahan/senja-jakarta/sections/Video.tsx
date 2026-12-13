import { YoutubeEmbed, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

/** The video on a videotron: a thick black frame with a strip of lights on top. */
export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section">
      <SectionHeading label="Video" title="Our Moment" />
      <div className="tpl-videotron">
        <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" />
      </div>
    </section>
  );
}
