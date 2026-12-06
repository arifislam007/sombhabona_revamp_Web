// Special national-day theme: 55th Victory Day of Bangladesh (16 December 1971 → 2026).
//
// The page is statically rendered, so the date check runs in the visitor's browser. A tiny inline
// script in <head> (see app/layout.tsx) adds the `victory` class to <html> before first paint, which
// switches the colour tokens in globals.css and reveals the Victory Day elements (Tailwind
// `victory:` variant). No flash of the normal theme, no hydration mismatch.
//
// Control it with NEXT_PUBLIC_VICTORY_THEME (read at build time):
//   "auto" (default) – on only inside the window below
//   "on"             – always on
//   "off"            – always off
// Anyone can preview it outside the window with ?victory=1 (or hide it with ?victory=0).
export const VICTORY_DAY = {
  edition: 55,
  // December is "Bijoyer Mash" (month of victory); the theme runs for the whole month.
  start: "2026-12-01T00:00:00+06:00", // Asia/Dhaka
  end: "2027-01-01T00:00:00+06:00", // exclusive: last day shown is 31 December
} as const;

type Mode = "auto" | "on" | "off";

function mode(): Mode {
  const m = process.env.NEXT_PUBLIC_VICTORY_THEME;
  return m === "on" || m === "off" ? m : "auto";
}

/** Inline script for <head>. Values are build-time constants, never user input. */
export function victoryThemeScript(): string {
  const start = Date.parse(VICTORY_DAY.start);
  const end = Date.parse(VICTORY_DAY.end);
  return `(function(){try{var m=${JSON.stringify(mode())};var q=new URLSearchParams(location.search).get("victory");if(q==="1")m="on";else if(q==="0")m="off";var n=Date.now();if(m==="on"||(m==="auto"&&n>=${start}&&n<${end}))document.documentElement.classList.add("victory")}catch(e){}})();`;
}
