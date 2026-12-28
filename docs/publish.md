---
title: Publish
description: GitHub Pages, or any other place for files.
order: 4
---

A site is a folder of files with relative links. Copy it to any web server or upload it to any static host.

Tell blud where it will be, here or as `url` in [blud.toml](configuration.md), and it adds a sitemap, canonical links and a page for wrong addresses:

```sh
blud build --url https://example.com/docs
```

## GitHub Pages

Choose "GitHub Actions" as the source under Settings, Pages. Then add `.github/workflows/docs.yml`:

```yaml
name: docs
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  docs:
    runs-on: ubuntu-24.04
    environment:
      name: github-pages
      url: ${{ steps.deploy.outputs.page_url }}
    steps:
      - uses: actions/checkout@v7
      - uses: jdx/mise-action@v5
        with:
          mise_toml: |
            [tools]
            "github:anomalyco/blood" = "0.0.25"
            "github:ryuzcorp/blud" = "0.2.0"
      - run: blood pkg fetch
      - run: blud build --url https://USER.github.io/REPOSITORY
      - uses: actions/upload-pages-artifact@v5
        with:
          path: site
      - id: deploy
        uses: actions/deploy-pages@v5
```

### A domain of your own

Enter it under Settings, Pages, and as `url` in blud.toml. [bloodpkgs.org](https://bloodpkgs.org/) gives projects for Blood a free one, such as `your-project.bloodpkgs.org`.

If the pages were elsewhere before, [`redirects`](configuration.md#content) keeps their old addresses alive.

Links to the source of examples and to other files go to the commit that the site was made from, if the project is on GitHub, GitLab or Codeberg.
