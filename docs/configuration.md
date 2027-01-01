---
title: Configuration
description: Every option of blud.toml, from the name of the site to its colors.
order: 3
---

blud needs no configuration. To change something, put a `blud.toml` next to `workspace.blood` or `package.blood`. This writes one with every option in it, as comments:

```sh
blud init
```

A broader example:

```toml
title = "Shapes"
description = "Shapes that know their area."
url = "https://example.com/docs"
logo = { light = "docs/logo.svg", dark = "docs/logo-dark.svg" }
banner = "Version 2 is out: [what is new](docs/changes.md)"
links = [
  { text = "Circle", href = "shapes.Circle" },
  { text = "Blog", href = "https://example.com/blog" },
]

[theme]
accent = "teal"
radius = "lg"
font = "Inter, sans-serif"

[footer]
text = "© 2026 Shapes, Inc."
links = [{ text = "License", href = "LICENSE" }]
```

An option that blud does not know, a value of the wrong kind, a file that is missing or a link that leads nowhere is an error, so a typo does not go unnoticed. Options of [the command](command.md) go before those of the file. All paths are relative to the file.

## Site

| Option | Default | |
| --- | --- | --- |
| `title` | the main package | The name in the header and in the titles of the pages. |
| `description` | the first sentence of the package or README | For search engines, `llms.txt` and shared links. |
| `url` | | Where the site will be. Adds a sitemap, canonical links and a 404 page. |
| `image` | | What a link to the start page shows when it is shared, about 1200 by 630 pixels. It needs `url`. |
| `cards` | `true` | A [picture for each page](found.md#shared-links) that shared links show. Without them they show `image`. |
| `organization` | | Who publishes the site: `{ text = "You, Inc.", href = "https://example.com" }`. |
| `repository` | what Git calls `origin` | Where the files are on the web. |
| `branch` | | Adds "Edit this page" to guides, which edits this branch on GitHub. |

## Content

| Option | Default | |
| --- | --- | --- |
| `visibility` | `"auto"` | `"auto"` shows what is `pub`, and all of an app. `"all"` and `"public"` decide it for all packages. |
| `exclude` | `[]` | Files and folders that are left out of the reference, such as `["pkg/internal"]`. |
| `docs` | `"docs"` | The folder with the [guides](writing.md#guides), or `false`. |
| `examples` | `"examples"` | The folder with the examples, or `false`. |
| `home` | | A custom `.md`, `.jsx`, or `.tsx` (Ilha) file that replaces `index.html`. |
| `pages` | `"pages"` | A folder of custom `.md`, `.jsx`, or `.tsx` (Ilha) pages (`pages/index.*` replaces `index.html`; files starting with `_` are ignored), or `false`. |
| `public` | | A folder of static files copied verbatim to the site root. |
| `source` | `true` | Pages with the source. Without them, links to it go to the repository. |
| `agents` | `true` | Markdown for each page, `llms.txt`, a skill and more [for agents](found.md#agents). |
| `agents.notes` | | Markdown that tells agents when and how to use your project. |
| `agents.training` | `true` | Whether models may learn from the site. It is a wish in `robots.txt`, and no lock. |
| `redirects` | | Old addresses and where they lead: `{ "quickstart" = "docs/start.md" }`. |
| `out` | `"site"` | Where the site is written. |

## Header and footer

| Option | |
| --- | --- |
| `logo` | One image, or `{ light = "..", dark = ".." }`. `text` is what stands next to it: `text = ""` shows the logo alone. |
| `icon` | The icon in the tab. blud finds `icon.svg`, `icon.png` or `favicon.ico` by itself, next to `blud.toml` or in `docs/`. |
| `banner` | A line above the header, in Markdown. |
| `links` | Links in the header, each with `text` and `href`. |
| `footer` | A text, or `{ text = "..", links = [..], credit = false }`. `credit` is "Made with blud". |

An `href`, and what a redirect leads to, is a web address, a file as in the Markdown of your README (`docs/start.md`, `examples/todo`, `LICENSE`), or the name of an item (`shapes.Circle`).

## Theme

| Option | Default | |
| --- | --- | --- |
| `theme.accent` | `"red"` | The color of links and marks: `red`, `orange`, `green`, `teal`, `blue`, `purple`, `pink` or any color of CSS, or one for each theme: `{ light = "#07c", dark = "#6bf" }`. |
| `theme.mode` | `"system"` | `"light"` or `"dark"` to start with one of them. |
| `theme.toggle` | `true` | Whether readers can choose. Without it all pages are in `theme.mode`. |
| `theme.radius` | `"md"` | How round corners are: `none`, `sm`, `md` or `lg`. |
| `theme.font` | the system's | Of the text, as in CSS. |
| `theme.code_font` | the system's | Of code. |

The named colors have enough contrast on both backgrounds. A font has to be on the reader's computer, or come from a style sheet of your own.

### Your own CSS

`css = "docs/style.css"` is added to the end of the style sheet, so it wins over everything else:

```css
:root {
  --background: #fffdf8;
  --radius-lg: 0;
}

:root[data-theme="dark"] {
  --background: #16130f;
}
```

The look is [coatx](https://ryuzcorp.com/coatx/), and these are its variables, each with its own value for dark pages:

| Variable | Of |
| --- | --- |
| `--background`, `--foreground` | the page and its text |
| `--muted`, `--muted-foreground` | quiet surfaces, and text that says less |
| `--border`, `--ring` | lines, and the mark of what has the focus |
| `--accent`, `--accent-foreground` | the entry of the navigation that you are on, or point at |
| `--card`, `--card-foreground` | cards and the navigation |
| `--popover`, `--popover-foreground` | the search |
| `--link` | links |
| `--k`, `--t`, `--f`, `--s`, `--n`, `--m`, `--c` | keywords, types, functions, strings, numbers, constants and comments in code |
| `--radius-xs` to `--radius-xl` | corners |
| `--font-sans`, `--font-mono` | the fonts |

### Your own HTML

`head = "docs/head.html"` is added to the `<head>` of every page as it is, for analytics, fonts or a verification.
