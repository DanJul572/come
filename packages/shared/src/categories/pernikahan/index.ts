import { defineCategory } from "../define";
import { defaultWaMessage, demoContent } from "./defaults";
import { pernikahanSections } from "./sections";
import { starter } from "./starter";
import { pernikahanStyles } from "./styles";
import { getEventDate, getOgDescription, getOgImage, getTitle, validatePernikahanContent } from "./summary";

export const pernikahan = defineCategory({
  code: "pernikahan",
  label: "Pernikahan",
  ogTitlePrefix: "The Wedding of",
  sections: pernikahanSections,
  styles: pernikahanStyles,
  defaultWaMessage,
  demoContent,
  starter,
  getTitle,
  getEventDate,
  getOgDescription,
  getOgImage,
  validateContent: validatePernikahanContent,
});

export { ACCOUNT_TYPES, STREAMING_PLATFORMS, TIME_ZONES } from "./sections";
export type { AccountType, PernikahanContent, StreamingPlatform, TimeZone } from "./sections";
