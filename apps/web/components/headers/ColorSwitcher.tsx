"use client";
import React, { useEffect, useState } from "react";

export default function ThemeSwitcherButton({
  defaultTheme = "dark",
}: {
  defaultTheme?: "light" | "dark";
}) {
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [colorScheme, setColorScheme] = useState<"light" | "dark">(defaultTheme);

  useEffect(() => {
    const stored = localStorage.getItem("color-scheme");
    if (stored === "light" || stored === "dark") {
      setColorScheme(stored);
    } else {
      setColorScheme(defaultTheme);
    }
    setShowSwitcher(true);
  }, [defaultTheme]);

  useEffect(() => {
    if (!showSwitcher) return;
    const current = document.documentElement.getAttribute("color-scheme");
    if (current !== colorScheme) {
      document.documentElement.setAttribute("color-scheme", colorScheme);
    }
  }, [colorScheme, showSwitcher]);

  const handleColorSwitch = () => {
    setColorScheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        localStorage.setItem("color-scheme", next);
      } catch {
        /* ignore quota / private mode */
      }
      return next;
    });
  };

  if (!showSwitcher) return null;

  return (
    <button
      id="color-switcher"
      className="mxd-color-switcher"
      type="button"
      role="switch"
      aria-label="Dark mode"
      aria-checked={colorScheme === "dark"}
      onClick={handleColorSwitch}
    >
      <i
        aria-hidden="true"
        className={
          colorScheme === "dark"
            ? "ph-bold ph-sun-horizon"
            : "ph-bold ph-moon-stars "
        }
      />
    </button>
  );
}
