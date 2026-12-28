// The site's theme: the seed-of-life skin by night (indigo and gold) or by
// day (cream and amethyst). app.html sets it on <html> before first paint.

export type Theme = "light" | "dark";

export const theme = $state<{ current: Theme }>({ current: "dark" });

/** Read what app.html decided. Call once in the browser. */
export function syncTheme(): void {
  theme.current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function toggleTheme(): void {
  theme.current = theme.current === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme.current;
  // The colour of the browser's own bar; app.html names it for each theme.
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = meta.dataset[theme.current] ?? meta.content;
  try {
    localStorage.setItem("theos-theme", theme.current);
  } catch {
    // private mode: the choice lasts for this visit only
  }
}
