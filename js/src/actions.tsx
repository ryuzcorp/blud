/// What a reader can do with the Markdown of a page: copy it, read it, or ask an assistant about it.
import { atom } from "ilha";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ilha/ui-sdk/menu";

type State = "idle" | "copied" | "failed";

const LABELS: Record<State, string> = { idle: "Copy page", copied: "Copied", failed: "Copy failed" };

const ASSISTANTS = [
  { name: "ChatGPT", href: "https://chatgpt.com/?hints=search&q=" },
  { name: "Claude", href: "https://claude.ai/new?q=" },
  { name: "Cursor", href: "https://cursor.com/link/prompt?text=" },
];

const source = (): HTMLLinkElement | null => document.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]');

/// Where an assistant finds the Markdown, or "" if the site does not say where it is on the web.
function address(): string {
  const site = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
  const file = source()?.getAttribute("href");
  return site === undefined || file === null || file === undefined ? "" : new URL(file, site).href;
}

async function text(): Promise<Blob> {
  const response = await fetch(source()?.href ?? "");
  if (!response.ok) throw new Error(`${response.status}`);
  return new Blob([await response.text()], { type: "text/plain" });
}

const open = (href: string): void => {
  window.open(href, "_blank", "noopener");
};

export const Actions = () => {
  const state = atom<State>("idle");
  const isOpen = atom(false);
  const copy = async () => {
    try {
      // With the promise and not its text, because Safari allows no copying after a wait.
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text() })]);
      state.set("copied");
    } catch {
      state.set("failed");
    }
    window.setTimeout(() => state.set("idle"), 1500);
  };
  const ask = (href: string) => open(href + encodeURIComponent(`Read ${address()} so I can ask you questions about this page.`));
  return (
    <div class="actions" role="group" aria-label="This page as Markdown">
      <button type="button" class="action" onclick={copy}>
        <span aria-live="polite">{LABELS[state()]}</span>
      </button>
      <Menu open={isOpen()} onOpenChange={(next) => isOpen.set(next)}>
        <MenuTrigger class="action action-more" aria-label="More for this page">
          <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
          </svg>
        </MenuTrigger>
        <MenuContent class="action-menu" side="bottom" align="end">
          <MenuItem class="action-item" onSelect={() => open(source()?.href ?? "")}>
            View as Markdown
          </MenuItem>
          {isOpen() && address() !== ""
            ? ASSISTANTS.map(({ name, href }) => (
                <MenuItem key={name} class="action-item" onSelect={() => ask(href)}>
                  Open in {name}
                </MenuItem>
              ))
            : null}
        </MenuContent>
      </Menu>
    </div>
  );
};
