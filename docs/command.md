---
title: The command
description: The options of blud build, and blud init.
order: 5
---

```sh
blud build [OPTIONS] [PROJECT]
blud init [PROJECT]
```

`blud init` writes a [blud.toml](configuration.md) with all options as comments.

`PROJECT` is a folder with a `workspace.blood` or a `package.blood`, or one inside of it. It is the current folder if you leave it out. Options go before what `blud.toml` says.

| Option | |
| --- | --- |
| `-o`, `--out DIR` | Where to write the site. The default is `site` in the project. |
| `--title TEXT` | The name of the site. The default is that of the package or workspace. |
| `--url URL` | Where the site will be, for a sitemap, canonical links and a 404 page. |
| `--private` | Show private items in libraries too. |
| `--public` | Show only public items in apps too. |
| `--blood PROGRAM` | The compiler to ask, also as the variable `BLOOD`. The default is `blood`. |

blud replaces a folder only if it made it. Files of yours in it, such as a `CNAME`, stay. Anything else is refused, so `-o .` cannot remove your sources.

It exits with 1 if there is no site, and with 2 if it does not understand the command.
