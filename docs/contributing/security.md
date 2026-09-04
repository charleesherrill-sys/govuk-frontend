# Security

## Escaping in Nunjucks macros

Component options that end in `text` (for example `text`, `titleText`,
`iconFallbackText`) are rendered as text nodes and escaped by Nunjucks. Options
that end in `html` (for example `html`, `titleHtml`, `summaryHtml`) are rendered
with the `safe` filter so services can pass markup such as links. They are
**intentionally unescaped**, so only ever pass trusted content to them –
anything derived from user input must go through the matching `text` option.

Attribute names and values passed through the `attributes` option are escaped by
the `govukAttributes` macro in
`packages/govuk-frontend/src/govuk/macros/attributes.njk`, unless a value is
explicitly flagged with `optional: false`/`safe`.

Heading levels are interpolated into tag names (`<h{{ headingLevel }}>`), so the
`govukHeadingLevel` macro in
`packages/govuk-frontend/src/govuk/macros/heading-level.njk` only allows the
integers 1 to 6 and falls back to the component's default level otherwise.

`packages/govuk-frontend/src/govuk/components/components.security.integration.test.js`
renders every component fixture with a hostile payload through its `text`
options and asserts the payload is escaped.

## Dependency audit

The published `govuk-frontend` package has **no runtime dependencies**, so
`npm audit` findings only ever affect the development and build tooling in this
repository, never services installing the package.

`npm audit` at the workspace root reported 57 advisories (36 high, 21 moderate,
0 critical). Upgrading the transitive dependencies that have non-breaking fixes
brings that down to 44 advisories (24 high, 20 moderate, 0 critical).

### Applied

Upgraded in `package-lock.json` (non-breaking, no direct dependency changes):
`basic-ftp`, `brace-expansion`, `browserslist`, `fast-uri`, `follow-redirects`,
`image-size`, `ip-address`, `joi`, `js-yaml`, `nanoid`, `postcss`,
`stream-json`, `tar`, `undici` and `ws`.

`shell-quote` (GHSA-g4rg-993r-mgx7, command injection) is pinned through
`overrides` in the root `package.json` because its parents request a vulnerable
range.

### Accepted

These are all build-time or test-time dependencies. The only fixes npm offers
are major downgrades of the tooling itself, which would lose browser and Sass
support we rely on, so they are accepted rather than remediated:

| Dependency                                                                                               | Reached through                         | Why it is accepted                                                                   |
| -------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| `extract-zip`                                                                                            | `puppeteer`, `@percy/core`              | Only fix is `@puppeteer/browsers@3.2.2`, a downgrade from the Puppeteer we test with |
| `fast-xml-parser`                                                                                        | `@percy/core`                           | Only fix is downgrading `@percy/cli`; used for visual regression in CI only          |
| `html-minifier`                                                                                          | `sassdoc-theme-default`                 | Only fix is `sassdoc@1.10.12`, a downgrade that cannot build our Sass docs           |
| `marked`                                                                                                 | `sassdoc-extras`                        | Same `sassdoc` downgrade                                                             |
| `sassdoc-extras`                                                                                         | `sassdoc-theme-default`                 | Same `sassdoc` downgrade                                                             |
| `immutable`                                                                                              | `browser-sync`                          | No fix available; `browser-sync` serves the review app locally                       |
| `uuid`                                                                                                   | `sockjs`, `snyk-nodejs-lockfile-parser` | Only fix is `webpack-dev-server@6`, a breaking change to the webpack example         |
| `qs`                                                                                                     | `govuk-prototype-kit`, `body-parser`    | Bundled inside the prototype kit tarball, so `overrides` cannot reach it             |
| `semver-regex`                                                                                           | `sassdoc` → `sass-convert`              | `sass-convert` pins `^1.0.0`; the fix is `semver-regex@3`, a breaking change         |
| `body-parser`, `engine.io`, `form-data`, `socket.io-parser`, `ws`, `follow-redirects`, `brace-expansion` | `govuk-prototype-kit`                   | Bundled inside the prototype kit tarball                                             |

Re-run the audit with:

```shell
npm audit
```

## Upstream security fixes

This fork was compared against `alphagov/govuk-frontend` `main`. The fork is an
ancestor of upstream `main` (133 commits behind at the time of writing) with no
diverging commits. None of those commits change `macros/attributes.njk`, the
`govukAttributes` escaping, or the `html`/`safe` handling in component
templates: the only template differences are the Service Navigation end slot
refactor and the new Language Navigation component, both feature work.

**No missing upstream security fixes were found.** The hardening in this
repository (heading level validation, the security test suite, and sanitising
echoed form values in the review app) is not present upstream either.
