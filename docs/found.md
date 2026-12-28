---
title: Be found
description: What a site tells search engines, shared links and agents.
order: 4
---

All of this is on by default. Most of it has whole addresses in it, so it needs the `url` of the site in [blud.toml](configuration.md) or `--url`.

## Search engines

- **Title and description** on every page: the title of an item says what it is (`shapes.Circle struct`), and its description is the first sentence of its comment. One without a comment gets a plain one, so comments are worth writing.
- **A canonical address**, so that copies of a page do not compete with it.
- **Structured data** in the words of [schema.org](https://schema.org): the site, the program with its repository and version, each page as `APIReference` or `TechArticle`, and its breadcrumbs. `organization` in blud.toml names the publisher.
- **`sitemap.xml`** with the day each page last changed, which is that of the last commit of its file. In CI this needs all commits: `fetch-depth: 0` for `actions/checkout`. Without them there are no days, rather than wrong ones.
- **`robots.txt`**, if the site is at the root of a host, where crawlers look for it.

Pages with source say `noindex`: the reference is what should be found. `noindex: true` in the front matter of a guide does the same for it.

## Shared links

A link in a chat or a post shows a picture of the page: its title, its first sentence, your logo and the accent of your theme. blud draws them itself while it builds, without a browser or the network. They are dark if `theme.mode` is.

- `image` in blud.toml is a picture of your own for the start page.
- `image: cover.png` in the front matter of a guide is one for that guide.
- `cards = false` draws none, and all pages show `image`.

The letters are Latin and Cyrillic. A page whose title has others shows `image`.

## Agents

| File | |
| --- | --- |
| `struct.Circle.md` for `struct.Circle.html` | The page as Markdown, and the same for every other page. |
| `llms.txt` | All pages with a line on each. |
| `llms-full.txt` | All pages as one text. |
| `pages.json` | All pages with their kind, address, description and day. |
| `skill.md` | An [agent skill](https://agentskills.io) with a map of the site. It is also at `/.well-known/agent-skills/`, where agents look for it. |
| `/.well-known/ai-catalog.json` | Names the files above for [registries](https://agenticresourcediscovery.org). |

Every page has "Copy page", and a menu that opens it in ChatGPT, Claude or Cursor.

Tell agents when to use your project and how to add it. This goes to the top of `llms.txt` and of the skill:

```toml
[agents]
notes = "Use Shapes when a program needs areas. Add it with `blood pkg add shapes`."
training = false
```

`training = false` asks crawlers not to train models on the site. `agents = false` leaves out all of these files.

GitHub Pages takes folders that begin with a dot, as `.well-known` does, only with `include-hidden-files: true`. The workflow in [Publish](publish.md) has it.
