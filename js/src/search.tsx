/// The search: a button that opens a dialog over all pages of the site.
import { atom, watch } from "ilha";
import { Command, CommandEmpty, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandList } from "@ilha/ui-sdk/command";
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@ilha/ui-sdk/dialog";
import { pieces, rank, toEntry, type Entry, type Hit, type Row } from "./rank.js";

type State = "idle" | "loading" | "ready" | "failed";

declare global {
  // Set by assets/search.js.
  var bludSearch: Row[] | undefined;
}

/// Not in an atom: those are copied into the HTML, and there may be 30,000.
let entries: Entry[] = [];
let isNewTab = false;

const root = (): string => document.documentElement.dataset.root ?? "";

/// With a script tag, because a page that was opened from the disk may not fetch.
function load(done: (state: State) => void): void {
  const script = document.createElement("script");
  script.src = `${root()}assets/search.js`;
  script.onload = () => {
    entries = (globalThis.bludSearch ?? []).map(toEntry);
    done("ready");
  };
  script.onerror = () => {
    script.remove();
    done("failed");
  };
  document.head.append(script);
}

function go(href: string): void {
  if (isNewTab) window.open(root() + href, "_blank", "noopener");
  else window.location.href = root() + href;
  isNewTab = false;
}

const Result = ({ hit }: { hit: Hit }) => (
  <CommandItem value={hit.entry.href} class="hit">
    <span class={`kind kind-${hit.entry.kind}`}>{hit.entry.kind}</span>
    <span class="hit-text">
      <span class="hit-name">{pieces(hit).map(({ text, isMarked }) => (isMarked ? <mark>{text}</mark> : text))}</span>
      {hit.entry.summary === "" ? null : <span class="hit-summary">{hit.entry.summary}</span>}
    </span>
  </CommandItem>
);

const Group = ({ title, kind }: { title: string; kind: string }) => {
  const hits = entries.filter((entry) => entry.kind === kind).slice(0, 12);
  return hits.length === 0 ? null : (
    <CommandGroup class="search-group">
      <CommandGroupLabel class="search-heading">{title}</CommandGroupLabel>
      {hits.map((entry) => (
        <Result key={entry.href} hit={{ entry, tier: 0, marks: [] }} />
      ))}
    </CommandGroup>
  );
};

const EMPTY: Record<State, string> = {
  idle: "",
  loading: "Loading…",
  ready: "Nothing found.",
  failed: "The search index could not be loaded.",
};

export const Search = () => {
  const isOpen = atom(false);
  const query = atom("");
  const state = atom<State>("idle");
  const hint = atom("Ctrl K");

  watch(isOpen, (open, { ssr }) => {
    if (ssr) return undefined;
    if (!open) query.set("");
    else if (state() === "idle" || state() === "failed") {
      state.set("loading");
      load((next) => state.set(next));
    }
    return undefined;
  });

  watch.once(({ ssr }) => {
    if (ssr) return undefined;
    if (navigator.platform.startsWith("Mac")) hint.set("⌘ K");
    const onKey = (event: KeyboardEvent) => {
      const isTyping = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]") !== null;
      const isShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      if (!isShortcut && (event.key !== "/" || isTyping || event.ctrlKey || event.metaKey || event.altKey)) return;
      event.preventDefault();
      isOpen.set(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const text = query().trim();
  const hits = state() === "ready" ? rank(entries, text, 50) : [];
  return (
    <Dialog open={isOpen()} onOpenChange={(open) => isOpen.set(open)}>
      <DialogTrigger class="search-trigger" aria-label="Search">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <span class="search-word">Search</span>
        <kbd>{hint()}</kbd>
      </DialogTrigger>
      <DialogBackdrop class="search-backdrop" />
      <DialogContent class="search-dialog">
        <DialogTitle class="sr-only">Search</DialogTitle>
        <Command class="search-command" filter={false} query={query()} onQueryChange={(next) => query.set(next)} onAction={go}>
          <div class="search-row">
            <CommandInput
              class="search-input"
              placeholder="Types, functions, guides"
              aria-label="Search"
              onkeydown={(event: KeyboardEvent) => {
                isNewTab = event.key === "Enter" && (event.ctrlKey || event.metaKey);
              }}
            />
            <DialogClose class="search-close" aria-label="Close">
              Esc
            </DialogClose>
          </div>
          <CommandList class="search-list">
            {text === "" ? (
              <>
                <Group title="Guides" kind="guide" />
                <Group title="Namespaces" kind="namespace" />
              </>
            ) : (
              hits.map((hit) => <Result key={hit.entry.href} hit={hit} />)
            )}
          </CommandList>
          {(text === "" && state() === "ready") || hits.length > 0 ? null : <CommandEmpty class="search-empty">{EMPTY[state()]}</CommandEmpty>}
        </Command>
      </DialogContent>
    </Dialog>
  );
};
