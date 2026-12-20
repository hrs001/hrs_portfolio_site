import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useTheme } from "@/hooks/useTheme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  return (
    <IconButton
      label={label}
      tooltip={label}
      onClick={toggleTheme}
    >
      {isDark ? <Sun size={24} aria-hidden /> : <Moon size={24} aria-hidden />}
    </IconButton>
  );
}