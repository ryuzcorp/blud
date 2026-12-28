/// Starts the islands, and adds what is too small to be one.
import { mount } from "ilha";
import { Actions } from "./actions.js";
import { Menu } from "./menu.js";
import { Search } from "./search.js";
import { Theme } from "./theme.js";

// A page from the disk may not read the file with its Markdown.
if (window.location.protocol === "file:") document.querySelector('[data-island="actions"]')?.remove();
for (const [name, view] of Object.entries({ search: Search, menu: Menu, theme: Theme, actions: Actions })) {
  const host = document.querySelector(`[data-island="${name}"]`);
  if (host !== null) mount(host, view, { hydrate: true });
}

function addCopyButtons(): void {
  // Without a secure connection there is no clipboard.
  if (navigator.clipboard === undefined) return;
  for (const pre of document.querySelectorAll("main :not(.source) > pre.code")) {
    const text = pre.textContent ?? "";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy";
    button.textContent = "Copy";
    button.onclick = async () => {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
      window.setTimeout(() => (button.textContent = "Copy"), 1500);
    };
    // Around it, so that the button stays in place when the code scrolls.
    const frame = document.createElement("div");
    frame.className = "copyable";
    pre.replaceWith(frame);
    frame.append(pre, button);
  }
}

/// Marks where the reader is in "On this page".
function followScroll(): void {
  const links = new Map<Element, Element>();
  for (const link of document.querySelectorAll<HTMLAnchorElement>(".toc a")) {
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (target !== null) links.set(target, link);
  }
  const targets = [...links.keys()];
  if (targets.length === 0) return;
  let current: Element | undefined;
  const update = () => {
    // The last one that starts above a line below the header.
    const next = links.get(targets.findLast((target) => target.getBoundingClientRect().top < 120) ?? targets[0]!);
    if (next === current) return;
    current?.removeAttribute("aria-current");
    next?.setAttribute("aria-current", "true");
    next?.scrollIntoView({ block: "nearest" });
    current = next;
  };
  let isWaiting = false;
  window.addEventListener(
    "scroll",
    () => {
      if (isWaiting) return;
      isWaiting = true;
      window.requestAnimationFrame(() => {
        isWaiting = false;
        update();
      });
    },
    { passive: true },
  );
  update();
}

/// `#L12` and `#L12-L20` on the page of a source file. A click on a number makes the first, one with Shift the second.
function markLines(): void {
  const source = document.querySelector(".source");
  if (source === null) return;
  const range = (): [number, number] | undefined => {
    const [, from, to] = /^#L(\d+)(?:-L(\d+))?$/.exec(window.location.hash) ?? [];
    return from === undefined ? undefined : [Number(from), Number(to ?? from)];
  };
  const show = (isFirst: boolean) => {
    for (const line of source.querySelectorAll(".line.marked")) line.classList.remove("marked");
    const [from, to] = range() ?? [1, 0];
    const last = Math.min(to, source.querySelectorAll(".line").length);
    for (let i = from; i <= last; i++) document.getElementById(`L${i}`)?.classList.add("marked");
    // The browser finds the first form by itself.
    if (isFirst && to > from) document.getElementById(`L${from}`)?.scrollIntoView();
  };
  source.addEventListener("click", (event) => {
    const { target, clientX, shiftKey } = event as MouseEvent;
    const line = target instanceof Element ? target.closest(".line") : null;
    if (line === null || clientX - line.getBoundingClientRect().left > 48) return;
    const at = Number(line.id.slice(1));
    const from = shiftKey ? (range()?.[0] ?? at) : at;
    window.history.replaceState(null, "", from === at ? `#L${at}` : `#L${Math.min(from, at)}-L${Math.max(from, at)}`);
    show(false);
  });
  window.addEventListener("hashchange", () => show(true));
  show(true);
}

addCopyButtons();
followScroll();
markLines();
// Only the navigation itself may move, not the page.
const side = document.querySelector("nav.side");
const current = side?.querySelector<HTMLElement>("[aria-current]");
if (side && current) side.scrollTop = current.offsetTop - side.clientHeight / 3;
