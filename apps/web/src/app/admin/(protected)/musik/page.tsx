import type { Metadata } from "next";
import { MusicTable } from "@/features/music";

export const metadata: Metadata = { title: "Musik" };

export default function MusicPage() {
  return <MusicTable />;
}
