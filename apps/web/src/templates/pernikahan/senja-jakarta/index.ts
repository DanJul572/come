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
 * Senja Jakarta (Pernikahan): the city at dusk. Monas and the towers of Sudirman against an
 * orange sky with kites, the names on a green street sign, a zebra crossing, Betawi
 * gigi balang trim and a TransJakarta LED ticker. Unlike the other templates the text is
 * aligned left, every title is a numbered bus stop ("Halte 03"), the countdown comes
 * before the couple, the couple stand on billboards, the love story is a row of bus
 * tickets swiped sideways, the gallery runs edge to edge and the envelope is a receipt.
 * Section order: @come/shared templates registry.
 * The thumbnail and link preview image are in apps/web/public/templates/senja-jakarta/.
 */
const template: TemplateModule<"pernikahan"> = {
  slug: "senja-jakarta",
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
  ogDefaultImage: getTemplateAssetUrl("senja-jakarta", "ogDefault"),
  musicPlayerClassName: "tpl-music",
};

export default template;
