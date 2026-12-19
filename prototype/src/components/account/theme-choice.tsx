"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { RadioCards } from "@/components/ui/radio-cards";

type ThemeValue = "light" | "dark" | "system";

/** Tema tercihi: seçim tarayıcıda (localStorage) hatırlanır; "Sistem" işletim sistemi ayarını izler. */
export function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const value = (mounted ? theme : "system") as ThemeValue;
  return (
    <RadioCards<ThemeValue>
      label="Tema"
      value={value}
      onValueChange={setTheme}
      compact
      columns="grid-cols-3"
      options={[
        { value: "light", label: "Açık", icon: <Sun className="size-4" aria-hidden /> },
        { value: "dark", label: "Koyu", icon: <Moon className="size-4" aria-hidden /> },
        { value: "system", label: "Sistem", icon: <Monitor className="size-4" aria-hidden /> },
      ]}
    />
  );
}
