"use client";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/ui/toast";
import { StoreProvider } from "@/state/store";
import { PreviewChip, usePreviewParams } from "@/components/palette/preview";
import { DiagnosticPanel } from "@/components/diagnostics/diagnostic-panel";
import { THEME_STORAGE_KEY } from "@/components/theme/boot-script";

export function Providers({ children }: { children: ReactNode }) {
  // Faz 1.1 palet karşılaştırması: ?tema= yalnızca bu sekmede geçici olarak zorlanır, kayıtlı tercih değişmez.
  const preview = usePreviewParams();
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange storageKey={THEME_STORAGE_KEY} forcedTheme={preview.theme}>
      <TooltipProvider delayDuration={250} skipDelayDuration={150}>
        <StoreProvider>
          <ToastProvider>
            {children}
            <PreviewChip params={preview} />
            <DiagnosticPanel />
          </ToastProvider>
        </StoreProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
