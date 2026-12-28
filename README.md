# blud

Documentation for [Blood](https://blood-lang.org/) libraries and apps, as a static site that is fast to make and fast to read. What rustdoc is to Rust and TypeDoc to TypeScript.

```sh
mise use -g github:ryuzcorp/blud
blud build path/to/project
```

The site is in `path/to/project/site`: files with relative links that work on GitHub Pages, on any other host, and from the disk. See one: [bxum's](https://bxum.bloodpkgs.org/), or [blud's own](https://blud.bloodpkgs.org/).

- **A page for everything**: types with their methods and implementations, traits with who implements them, services with their layers, functions with what they need and how they fail. Types in declarations and names in comments are links.
- **More than the reference**: your README, the guides in `docs/`, the projects in `examples/` and the highlighted source.
- **A search over all of it** with Ctrl K, that also works from the disk.
- **Easy to find**: a picture for each page that shared links show, structured data, a sitemap with dates, and descriptions everywhere.
- **For agents too**: each page is there as Markdown, `llms.txt` lists them, and a skill tells agents how to use your project.
- **Exact**: the names come from the Blood compiler, not from a guess at the syntax. A project that does not load gets no wrong documentation, but the compiler's message.
- **Fast**: all of bxum, with 338 pages and a picture for each, takes 0.7 seconds, and 0.5 of these are the compiler. Blood's standard library and packages, with 15,825 pages, take 9. A page is complete without JavaScript.

It needs Blood in the `PATH`, 0.0.22 or later, and nothing else. There are static binaries for Linux on x86-64 and arm64.

## Documentation

- [Get started](docs/start.md)
- [Write documentation](docs/writing.md)
- [Configuration](docs/configuration.md): title, logo, links, colors, fonts and your own CSS, in one `blud.toml`
- [Be found](docs/found.md), by search engines, in shared links and by agents
- [Publish](docs/publish.md), on GitHub Pages or anywhere else
- [The command](docs/command.md)

What may come next is in [ROADMAP.md](ROADMAP.md).

## How it works

blud is written in Blood. It asks `blood show --json` for all definitions of a project at once, takes each apart, and writes the pages on all cores (`pkg/blud/src`: `read/`, `render/`, `site/`).

What moves on a page is made with [ilha](https://github.com/ilhajs/ilha), and how it looks is from [coatx](https://ryuzcorp.com/coatx/) (`js/`). Both are bundled when blud itself is built, with [Nub](https://github.com/nubjs/nub) on [Bless](https://github.com/ryuzcorp/bless), and are a part of the binary.

## Work on blud

Besides Blood you need Bless and Nub:

```sh
./scripts/check.sh   # frontend, blood check, lint and tests
./scripts/build.sh   # bin/blud
./tests/run.sh       # makes the site of tests/project and looks at it
```

## License

MIT, see [LICENSE](LICENSE). The licenses of what is bundled are in the release archives.
