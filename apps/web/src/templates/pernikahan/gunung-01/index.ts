import { getTemplateAssetUrl } from "@come/shared";
import type { TemplateModule } from "@/templates/_core";
import { Layout } from "./Layout";
import { Acara } from "./sections/Acara";
import { Amplop } from "./sections/Amplop";
import { Countdown } from "./sections/Countdown";
import { Cover } from "./sections/Cover";
import { Galeri } from "./sections/Galeri";
import { LiveStreaming } from "./sections/LiveStreaming";
import { LoveStory } from "./sections/LoveStory";
import { Mempelai } from "./sections/Mempelai";
import { Pembuka } from "./sections/Pembuka";
import { Penutup } from "./sections/Penutup";
import { Rsvp } from "./sections/Rsvp";
import { Ucapan } from "./sections/Ucapan";
import { Video } from "./sections/Video";

/**
 * Menuju Puncak (Pernikahan): mountain theme for hikers in pine green, slate, mist and sunrise
 * orange on map paper, with layered ridges, a rising sun and topographic lines drawn in SVG,
 * peak-topped portraits, starry night sections and the love story as a trail of summits.
 * Section order: @come/shared templates registry.
 * The thumbnail and link preview image are in apps/web/public/templates/gunung-01/.
 */
const template: TemplateModule<"pernikahan"> = {
  slug: "gunung-01",
  categoryCode: "pernikahan",
  Layout,
  sections: {
    cover: Cover,
    pembuka: Pembuka,
    mempelai: Mempelai,
    acara: Acara,
    countdown: Countdown,
    galeri: Galeri,
    video: Video,
    love_story: LoveStory,
    rsvp: Rsvp,
    ucapan: Ucapan,
    amplop: Amplop,
    live_streaming: LiveStreaming,
    penutup: Penutup,
  },
  ogDefaultImage: getTemplateAssetUrl("gunung-01", "ogDefault"),
  musicPlayerClassName: "tpl-music",
};

export default template;
