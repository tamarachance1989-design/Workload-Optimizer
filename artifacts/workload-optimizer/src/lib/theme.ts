import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";

export const THEME_HUES: Record<string, number> = {
  green: 160,
  teal: 185,
  emerald: 150,
  forest: 130,
  sage: 110,
};

export function ThemeApplier() {
  const { user } = useAuth();

  useEffect(() => {
    const hue = THEME_HUES[user?.themeColor ?? "green"] ?? THEME_HUES.green;
    const root = document.documentElement;
    root.style.setProperty("--primary", `${hue} 60% 25%`);
    root.style.setProperty("--ring", `${hue} 60% 25%`);
    root.style.setProperty("--sidebar", `${hue} 40% 10%`);
    root.style.setProperty("--sidebar-accent", `${hue} 40% 20%`);
    root.style.setProperty("--chart-1", `${hue} 60% 25%`);
    root.style.setProperty("--chart-2", `${hue - 20} 40% 45%`);
  }, [user?.themeColor]);

  return null;
}
