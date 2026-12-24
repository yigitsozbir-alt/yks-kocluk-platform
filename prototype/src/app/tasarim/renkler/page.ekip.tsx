import type { Metadata } from "next";
import { PaletteCompare } from "@/components/palette/palette-compare";

export const metadata: Metadata = { title: "Renk kimliği karşılaştırması" };

export default function Page() {
  return <PaletteCompare />;
}
