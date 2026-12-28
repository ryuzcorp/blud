/// On narrow screens, a button that opens the navigation of the site in a drawer.
import { atom, unsafe, watch } from "ilha";
import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@ilha/ui-sdk/drawer";

export const Menu = () => {
  const isOpen = atom(false);
  watch(isOpen, (open, { ssr }) => {
    if (ssr || !open) return undefined;
    const frame = window.requestAnimationFrame(() => document.querySelector(".menu-body [aria-current]")?.scrollIntoView({ block: "center" }));
    return () => window.cancelAnimationFrame(frame);
  });
  // A copy of the page's own navigation, whose text blud has already escaped.
  const links = () => (isOpen() ? unsafe(document.querySelector(".shell > nav.side")?.innerHTML ?? "") : null);
  return (
    <Drawer open={isOpen()} onOpenChange={(open) => isOpen.set(open)} side="left">
      <DrawerTrigger class="menu-trigger" aria-label="Menu">
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
          <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
        </svg>
      </DrawerTrigger>
      <DrawerBackdrop class="menu-backdrop" />
      <DrawerContent class="menu-sheet">
        <DrawerTitle class="sr-only">Menu</DrawerTitle>
        <DrawerClose class="menu-close" aria-label="Close">
          Close
        </DrawerClose>
        <nav class="menu-body links" aria-label="Site">
          {links()}
        </nav>
      </DrawerContent>
    </Drawer>
  );
};
