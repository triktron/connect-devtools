// Match the DevTools host theme by toggling the design-token dark class on the
// root element. The vendored tokens define dark values under
// `:root.theme-with-dark-background` and refine containers under
// `.baseline-default`.
export function applyTheme(): void {
  const root = document.documentElement;
  root.classList.add("baseline-default");

  const themeName = chrome.devtools?.panels?.themeName;
  const dark =
    themeName === "dark" ||
    (themeName === undefined &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);

  root.classList.toggle("theme-with-dark-background", dark);
}
