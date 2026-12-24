"use client";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

// The saved choice is applied before the page paints by the script in app/layout.tsx.
export default function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {
      // Storage can be blocked; the choice then lasts until the page reloads.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between dark and light mode"
      className={cn("p-2 rounded-full text-zinc-500 hover:text-foreground transition-colors", className)}
    >
      <Sun className="w-4 h-4 hidden dark:block" />
      <Moon className="w-4 h-4 dark:hidden" />
    </button>
  );
}
