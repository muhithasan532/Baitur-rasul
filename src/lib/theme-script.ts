export type ThemeMode = "light" | "dark" | "system";

/** Blocking inline script: applies the saved theme before first paint (prevents a flash). */
export function themeScript(storageKey: string, defaultMode: ThemeMode) {
  return `(function(){try{var m=localStorage.getItem(${JSON.stringify(storageKey)})||${JSON.stringify(defaultMode)};var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;
}
