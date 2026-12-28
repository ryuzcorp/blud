---
title: Write documentation
description: What blud reads, and how names become links.
order: 2
---

Documentation is Markdown in `///` comments, as `blood show --docs` and editors read it too.

```blood
/// A stack of plates.
///
///     let s = Stack.new()
///     s.push("plate")
///
/// It never holds more than [[Stack.MAX]].
pub struct Stack {
    /// From the bottom to the top.
    pub plates: Vec<str>
}
```

The first sentence stands for the whole in lists and in the search, so let it say what the thing is.

## Where comments go

| Above | Is shown |
| --- | --- |
| an item | on its page |
| a field, a variant, a function of a trait or service | below the declaration of its owner; one without a comment is only in the declaration |
| `pub fn Stack.push` or `pub const Stack.MAX` | on the page of `Stack` |
| an `impl` | with the implementation, on the pages of the type and of the trait |
| `namespace` at the top of a file | on the page of the namespace |
| `Package` in package.blood | on the start page, and on that of the package if it has no README.md |

## Links

`[[Stack.push]]` is a link to that item. A name is looked up as in code: first in the namespace of the comment, then in those around it, then as a whole name. Code that is just a name becomes a link as well if it has a capital, a dot or `()`, such as `` `Stack` ``, `` `Stack.push` `` and `` `push()` ``, and so do the types in declarations. A name that blud does not know is shown as code.

Links to files work on GitHub and on the site: one to `docs/start.md` leads to the guide, one to `examples/todo` to the example, one to `src/stack.blood` to the source. Other files of the project open in the repository.

## Code

A block that is indented by four spaces, or fenced without a language, is Blood in a `///` comment. In Markdown files, name the language.

## Notes and warnings

Those of GitHub work, with `NOTE`, `TIP`, `IMPORTANT`, `WARNING` and `CAUTION`:

```md
> [!WARNING]
> The stack may tip over.
```

## Guides

Each Markdown file in `docs/` is a guide. Front matter is optional:

```yaml
---
title: Get started
description: One sentence for lists and the search.
order: 1
---
```

Without a `title` it is the first heading. Guides are sorted by `order`, and those without one follow by their path. `label` is a shorter title for the navigation. `edit: false` leaves out "Edit this page", for a guide that a script writes. `image: cover.png` is what links to the guide show when they are shared, instead of a picture that blud draws. `noindex: true` keeps it out of search engines and away from agents.

A folder in `docs/` is a group of its own: `docs/advanced/links.md` is below "Advanced". `group: Advanced` does the same without a folder.

Images next to a guide are copied to the site: `![A circle](circle.svg)`.
