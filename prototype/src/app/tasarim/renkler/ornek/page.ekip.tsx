import type { Metadata } from "next";
import { PaletteSpecimen } from "@/components/palette/specimen";
import { PreviewStrip } from "@/components/shell/preview-strip";

export const metadata: Metadata = { title: "Palet örneği" };

export default function Page() {
  return (
    <>
      <PreviewStrip innerClassName="px-5 sm:px-6" />
      <PaletteSpecimen />
    </>
  );
}
