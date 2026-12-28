/// Which coatx component each part of a page is. build.ts writes the rules of a recipe under the selector here, so the pages look like
/// coatx and still have short class names: a sidebar may have 300 links, and the names of one coatx button are 450 bytes.
import { accordionItem, accordionTrigger } from "coatx/accordion";
import { alert, alertTitle } from "coatx/alert";
import { badge } from "coatx/badge";
import { breadcrumbItem, breadcrumbLink, breadcrumbList, breadcrumbPage, breadcrumbSeparator } from "coatx/breadcrumb";
import { button } from "coatx/button";
import { buttonGroup } from "coatx/button-group";
import { card, cardDescription, cardTitle } from "coatx/card";
import { command, commandEmpty, commandGroup, commandGroupHeading, commandInput, commandInputWrapper, commandItem, commandList } from "coatx/command";
import { dialogBackdrop, dialogContent } from "coatx/dialog";
import { drawerBackdrop, drawerContent } from "coatx/drawer";
import { empty, emptyDescription, emptyTitle } from "coatx/empty";
import { item, itemActions, itemDescription, itemGroup, itemTitle } from "coatx/item";
import { kbd } from "coatx/kbd";
import { menuContent, menuItem } from "coatx/menu";
import { pagination } from "coatx/pagination";
import { segmentedControl, segmentedControlItem } from "coatx/segmented-control";
import { separator } from "coatx/separator";
import {
  sidebar,
  sidebarContent,
  sidebarGroup,
  sidebarGroupLabel,
  sidebarMenu,
  sidebarMenuBadge,
  sidebarMenuButton,
  sidebarMenuItem,
  sidebarMenuSub,
} from "coatx/sidebar";
import { table, tableBody, tableCell, tableContainer, tableHead, tableHeader, tableRow } from "coatx/table";
import { blockquote, h1, h3, h4, inlineCode, large, lead, list, muted, p } from "coatx/typography";

export const coats: Record<string, string> = {
  // The header
  ".skip": button(),
  ".menu-trigger": button({ variant: "outline", size: "icon" }),
  ".search-trigger": button({ variant: "outline" }),
  ".search-trigger kbd": kbd(),
  ".top > .elsewhere a": button({ variant: "ghost" }),
  ".themes": segmentedControl(),
  ".theme-option": segmentedControlItem({ size: "sm" }),

  // The navigation, the same in the drawer, and the list of headings
  ".side": `${sidebar()} ${sidebarContent()}`,
  ".menu-backdrop": drawerBackdrop(),
  ".menu-sheet": drawerContent({ direction: "left" }),
  ".menu-close": button({ variant: "ghost", size: "sm" }),
  ".menu-body": sidebarContent(),
  ".links section": sidebarGroup(),
  ".links h2": sidebarGroupLabel(),
  ".links ul": sidebarMenu(),
  ".links li > ul": sidebarMenuSub(),
  ".links li": sidebarMenuItem(),
  ".links a": sidebarMenuButton(),
  ".links a[aria-current]": sidebarMenuButton({ active: true }),
  ".links .count": sidebarMenuBadge(),

  // The search
  ".search-backdrop": dialogBackdrop(),
  ".search-dialog": dialogContent({ size: "lg" }),
  ".search-command": command(),
  ".search-row": commandInputWrapper(),
  ".search-input": commandInput(),
  ".search-close": button({ variant: "outline", size: "xs" }),
  ".search-list": commandList(),
  ".search-group": commandGroup(),
  ".search-heading": commandGroupHeading(),
  ".search-empty": commandEmpty(),
  ".hit": commandItem(),

  // The top of a page, and its end
  ".crumbs ol": breadcrumbList(),
  ".crumbs li": breadcrumbItem(),
  ".crumbs li + li::before": breadcrumbSeparator(),
  ".crumbs a": breadcrumbLink(),
  ".crumbs [aria-current]": breadcrumbPage(),
  ".actions": buttonGroup(),
  ".action": button({ variant: "outline", size: "sm" }),
  ".action-menu": menuContent(),
  ".action-item": menuItem(),
  ".meta": muted(),
  ".lead": lead(),
  ".kind": badge({ variant: "secondary" }),
  ".mark": badge({ variant: "outline" }),
  ".pager": pagination(),
  ".pager a": button({ variant: "outline" }),
  footer: muted(),
  ".empty": empty(),
  ".empty h1": emptyTitle(),
  ".empty p": emptyDescription(),
  ".empty a": button({ variant: "outline" }),

  // Text
  "main h1": h1(),
  "main h2": h3(),
  "main h3": h4(),
  "main :is(h4, h5, h6)": large(),
  ".prose p": p(),
  ".prose :is(ul, ol)": list(),
  ".prose blockquote:not(.alert)": blockquote(),
  ".alert.note": alert({ variant: "info" }),
  ".alert.tip": alert({ variant: "success" }),
  ".alert.important": alert(),
  ".alert.warning": alert({ variant: "warning" }),
  ".alert.caution": alert({ variant: "destructive" }),
  ".alert > strong": alertTitle(),
  ".prose hr": separator(),
  ".prose :not(pre) > code": inlineCode(),
  ".prose details": accordionItem(),
  ".prose summary": accordionTrigger(),
  ".table": tableContainer(),
  table: table(),
  thead: tableHeader(),
  tbody: tableBody(),
  tr: tableRow(),
  th: tableHead(),
  td: tableCell(),
  ".copy": button({ variant: "outline", size: "xs" }),

  // Lists of items, and the parts of one
  ".items": itemGroup(),
  ".items > :is(div, li)": item({ size: "sm" }),
  ".items dt": itemTitle(),
  ".items dd": itemDescription(),
  ".items .source": itemActions(),
  ".source": muted(),
  ".card": card(),
  ".card strong": cardTitle(),
  ".card span": cardDescription(),
};
