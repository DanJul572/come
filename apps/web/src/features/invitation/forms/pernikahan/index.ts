import type { PernikahanContent } from "@come/shared";
import type { ComponentType } from "react";
import { AcaraForm, AmplopForm, LiveStreamingForm, LoveStoryForm } from "./list-forms";
import { MempelaiForm } from "./MempelaiForm";
import {
  CountdownForm,
  CoverForm,
  GaleriForm,
  PembukaForm,
  PenutupForm,
  RsvpForm,
  UcapanForm,
  VideoForm,
} from "./simple-forms";

type SectionKey = keyof PernikahanContent;

/** One form per section. Typed by section key, so a new section without a form fails the build. */
export const pernikahanForms: Record<SectionKey, ComponentType> = {
  cover: CoverForm,
  pembuka: PembukaForm,
  mempelai: MempelaiForm,
  acara: AcaraForm,
  countdown: CountdownForm,
  galeri: GaleriForm,
  video: VideoForm,
  love_story: LoveStoryForm,
  rsvp: RsvpForm,
  ucapan: UcapanForm,
  amplop: AmplopForm,
  live_streaming: LiveStreamingForm,
  penutup: PenutupForm,
};
