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
 * Kota Neon (Pernikahan): a futuristic city at night in midnight navy with magenta and
 * cyan neon, a city skyline with lit windows drawn in SVG over a moving perspective grid,
 * arch-window portraits, the love story as stations on a metro line and the digital
 * envelope as transit cards.
 * Section order: @come/shared templates registry.
 * The thumbnail and link preview image are in apps/web/public/templates/neo-city-01/.
 */
const template: TemplateModule<"pernikahan"> = {
  slug: "neo-city-01",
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
  ogDefaultImage: getTemplateAssetUrl("neo-city-01", "ogDefault"),
  musicPlayerClassName: "tpl-music",
};

export default template;
