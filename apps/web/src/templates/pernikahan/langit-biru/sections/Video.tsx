import { YoutubeEmbed, type SectionProps } from "@/templates/_core";

/** The video from edge to edge, its title as a caption at the lower right. */
export function Video({ data }: SectionProps<"pernikahan", "video">) {
  return (
    <section className="tpl-section flex flex-col-reverse px-0">
      <h2 className="tpl-display mt-5 px-7 text-right text-[1.75rem]">Video Kami</h2>
      <YoutubeEmbed url={data.urlYoutube} title="Video pernikahan" />
    </section>
  );
}
