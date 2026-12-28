/// The choice of light, dark or the system's colors. THEME_BOOT has already applied it when this starts.
import { atom, watch } from "ilha";
import { SegmentedControl, SegmentedControlItem } from "@ilha/ui-sdk/segmented-control";
import { theme } from "coatx/themes.stylex";

type Mode = "light" | "system" | "dark";

const KEY = "blud-theme";
const isMode = (value: unknown): value is Mode => value === "light" || value === "system" || value === "dark";

function read(): Mode {
  try {
    const saved = window.localStorage.getItem(KEY);
    return isMode(saved) ? saved : "system";
  } catch {
    // The browser keeps nothing for this page.
    return "system";
  }
}

function save(mode: Mode): void {
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // It lasts for this page then.
  }
}

function apply(mode: Mode): void {
  const isDark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const { classList, style } = document.documentElement;
  classList.remove(...theme("light").split(" "), ...theme("dark").split(" "));
  classList.add(...theme(isDark ? "dark" : "light").split(" "));
  style.colorScheme = isDark ? "dark" : "light";
}

const Icon = ({ mode }: { mode: Mode }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {mode === "light" ? (
      <path d="M8 5.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5ZM8 1.5v1M8 13.5v1M1.5 8h1M13.5 8h1M3.4 3.4l.7.7M11.9 11.9l.7.7M3.4 12.6l.7-.7M11.9 4.1l.7-.7" />
    ) : mode === "dark" ? (
      <path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z" />
    ) : (
      <path d="M2.25 3h11.5v7.5H2.25ZM6 13.5h4M8 10.5v3" />
    )}
  </svg>
);

export const Theme = () => {
  const mode = atom<Mode>("system");
  watch.once(({ ssr }) => {
    if (ssr) return undefined;
    mode.set(read());
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply(read());
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  });
  const choose = (next: unknown) => {
    if (!isMode(next)) return;
    mode.set(next);
    save(next);
    apply(next);
  };
  return (
    <SegmentedControl aria-label="Colors" class="themes" value={mode()} onValueChange={choose}>
      {(["light", "system", "dark"] as const).map((name) => (
        <SegmentedControlItem key={name} value={name} class="theme-option" aria-label={name} title={name}>
          <Icon mode={name} />
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
};
