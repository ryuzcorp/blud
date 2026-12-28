---
title: Get started
description: Install blud, and make the site of a project.
order: 1
---

blud reads a [Blood](https://blood-lang.org/) library or app and writes its documentation as a static site: a page for every type, trait, service and function, your README and guides, the examples and the source, with a search over all of it. The site is plain files that work on any host, in any folder, and from the disk.

## Install

With [mise](https://mise.jdx.dev), on Linux (x86-64, arm64) and macOS (arm64):

```sh
mise use -g github:ryuzcorp/blud
```

Or into `/usr/local/bin` or `~/.local/bin`:

```sh
curl -fsSL https://raw.githubusercontent.com/ryuzcorp/blud/main/scripts/install.sh | sh
```

blud asks the Blood compiler what is in a project, so `blood` has to be in your `PATH`. It needs nothing else.

## Make a site

```sh
blud build path/to/project
```

The site is in `path/to/project/site`: open its `index.html`. The project has to load: if `blood check` finds a syntax error or an unknown name, blud shows the same message and leaves the last site as it is. In a fresh clone, run `blood pkg fetch` first.

Add `site/` to `.gitignore`, and see how to [change its look](configuration.md) and [publish it](publish.md).

## What is in it

- **Packages.** In a workspace all members are on one site and link to each other. Those below `examples`, `tests` and `bench` are not part of the reference. Dependencies are left out.
- **What is public.** A library shows what is `pub`. An app, which is a package with a `main`, shows everything, and marks what is private. `--public` and `--private` decide it for all packages.
- **README.md** is the start page, and that of a package is on the page of the package.
- **docs/** holds the [guides](writing.md#guides).
- **examples/** become pages with their source.
- **For agents**, every page is also there as Markdown, with `.md` for `.html`, and `llms.txt` lists them.
