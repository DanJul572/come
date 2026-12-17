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
 * Kelopak Mawar (Pernikahan): red rose theme in rose red, deep wine, blush and ivory with
 * thin gold lines, roses drawn in SVG, falling petals on the cover, oval portraits and wine
 * sections. Section order: @come/shared templates registry.
 * The thumbnail and link preview image are in apps/web/public/templates/mawar-merah-01/.
 */
const template: TemplateModule<"pernikahan"> = {
  slug: "mawar-merah-01",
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
  ogDefaultImage: getTemplateAssetUrl("mawar-merah-01", "ogDefault"),
  musicPlayerClassName: "tpl-music",
};

export default template;
