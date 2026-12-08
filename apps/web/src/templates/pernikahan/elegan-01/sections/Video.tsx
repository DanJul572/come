import { YoutubeEmbed, type SectionProps } from "@/templates/_core";
import { SectionHeading } from "../components/SectionHeading";

export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section">
      <SectionHeading eyebrow="Video" title="Our Moment" />
      <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" className="rounded-xl" />
    </section>
  );
}
