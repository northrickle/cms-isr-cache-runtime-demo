"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { getPathname, usePathname } from "@/i18n/navigation";
import { languageNames, routing, type Locale } from "@/i18n/routing";

const themeEvent = "site-theme-change";
const darkPreference = "(prefers-color-scheme: dark)";

function isDark() {
  const theme = document.documentElement.dataset.theme;
  return theme ? theme === "dark" : window.matchMedia(darkPreference).matches;
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(darkPreference);
  media.addEventListener("change", listener);
  window.addEventListener(themeEvent, listener);
  return () => {
    media.removeEventListener("change", listener);
    window.removeEventListener(themeEvent, listener);
  };
}

function toggleTheme() {
  const theme = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(themeEvent));
}

export default function SiteTools({
  locale,
  labels,
  showLanguages,
  themeFirst = false,
}: {
  locale: Locale;
  labels: { language: string; light: string; dark: string };
  showLanguages: boolean;
  themeFirst?: boolean;
}) {
  const pathname = usePathname();
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const languages = showLanguages && (
    <nav aria-label={labels.language} className="flex gap-2">
      {routing.locales.map((language) =>
        language === locale ? (
          <span
            key={language}
            aria-current="page"
            title={languageNames[language]}
            className="font-bold underline"
          >
            {language.toUpperCase()}
          </span>
        ) : (
          <a
            key={language}
            href={getPathname({ href: pathname, locale: language })}
            hrefLang={language}
            title={languageNames[language]}
            className="text-ink-muted hover:underline"
          >
            {language.toUpperCase()}
          </a>
        ),
      )}
    </nav>
  );
  const themeToggle = (
    <button
      type="button"
      aria-label={dark ? labels.light : labels.dark}
      onClick={toggleTheme}
      className="grid size-9 cursor-pointer place-items-center rounded-full border border-line"
    >
      {dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
    </button>
  );

  return (
    <div className="flex items-center gap-4 font-mono text-xs md:justify-end">
      {themeFirst ? themeToggle : languages}
      {themeFirst ? languages : themeToggle}
    </div>
  );
}
