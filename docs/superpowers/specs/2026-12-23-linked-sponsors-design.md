# Linked sponsors in the READMEs

Status: implemented in `sponsors-data`. The READMEs and websites of the projects come later.

## Why

The README shows all sponsors in one SVG image inside one link. A company therefore cannot have its own link, although the Partner tier ($250) and higher promise a large logo "with a link and a short tagline". With one active sponsor, the empty places also make the section look deserted.

## Goals

- Every company from $100 a month has its own image and its own link in the README.
- Partner, Special and Premier show a tagline below the logo.
- Only real sponsors show. There are no empty places.
- A "Become a sponsor" button replaces the empty places as the invitation.
- New sponsors reach the READMEs with almost no manual work.

## Non-goals

- Changes to the websites now. Both read GitHub directly and ignore `overrides.json`. Later they switch to `generated/<project>/sponsors.json`, which has the links, logos, taglines and kept tiers.
- Changes to the GitHub Sponsors tiers.
- Individual links for backers, supporters and small past sponsors.

## Look

Decided with Edoardo from mockups:

- No cards and no borders. Logos sit directly on the page, in their own colors, centered.
- Each tier has a label between two thin lines that fade out. A tier with no sponsors does not show.
- Names are only for larger amounts: next to the avatar of partners and higher, and of past sponsors who gave $250 or more. Backers show their name too, which `backerNames` in `src/config.ts` turns off. Supporters show as avatars only.
- The size of the logo shows the tier. The tagline is centered below the logo, in muted grey.
- The button is a solid pill with a heart and "Become a sponsor": black with white text in the light theme, white with black text in the dark theme. It is monochrome for every project, Morph included. The heart is pink and beats lightly, and stays still under `prefers-reduced-motion`.

With monochrome buttons and no cards, nothing differs between the projects any more. One shared look replaces `src/looks/morph.ts` and `src/looks/next-safe-action.ts`.

Order, from top to bottom:

| Row | Content | Link |
| --- | --- | --- |
| Premier, Special, Partner | logo and tagline, one row per tier | the company |
| Sponsor | logo | the company |
| Backers | one image of avatars | GitHub Sponsors |
| Supporters | one image of smaller avatars | GitHub Sponsors |
| Past sponsors, $100 or more | small logo in its own colors, because brand rules often forbid changes | the company |
| Other past sponsors | one image of small avatars | GitHub Sponsors |
| Button | "Become a sponsor" | GitHub Sponsors |

A row with no sponsors does not show.

## Approaches

1. **Generated HTML block, copied into each README by a GitHub Action (proposed).** Links are direct and the README holds only real sponsors. npm shows new links only after the next release.
2. **Fixed numbered places with redirects on the websites.** npm stays current, but the redirects need upkeep and the README holds invisible images for the free places.
3. **Links written by hand.** No automation to build, but every change needs an edit in every repo.

Edoardo picked the look and asked for this system. The workflow in the project repos is not built yet.

## Generated files

- `generated/companies/<login>-light.svg` and `-dark.svg`: one pair per company, current or past.
- `generated/button-*.svg`, `generated/labels/<tier>-*.svg`, `generated/<project>/backer-*.svg`, `supporter-*.svg` and `past-*.svg`: light and dark.
- `generated/<project>/sponsors.json`: the sponsors of the project, for its website. `generated/sponsors.json` has all of them.
- `generated/<project>/readme.html`: the complete block, with `<picture>` elements, links and alt texts. All values are HTML-escaped.

Images carry their own size, and the block sets no width. A new logo, tagline or avatar therefore appears without a README change. Only a new or departed company, a new link or a new order changes the block.

A company image is never deleted, because published READMEs may still point to it. A company that stops keeps the same file, now in the small past style. If a sponsor is no longer public, the file becomes an empty image.

### Old image URLs

These URLs are in published READMEs and must keep working: `sponsors.svg` (npm, next-safe-action 8.x), `generated/morph-light.svg` (npm, @morphtools/core 0.2.0), and the other `morph` and `next-safe-action` images (GitHub). They all get the full section as one image in the new look. The empty places disappear there on the first run, before any README changes.

## Overrides

New optional fields in `overrides.json`:

- `logo`: the full company logo including its name, as an SVG file with a `viewBox` in `logos/`.
- `logoDark`: the version for the dark theme. Without it, `logo` is used in both themes.

- `tagline`: the text below the logo, separate from `description`, which stays the longer text for the websites.
- `tier` and `until`: keep a sponsor in at least this tier until a date, for a company that must show before it pays or that pays once. GitHub alone would show it late, or only as a past sponsor.
- `projects`: the projects that show the sponsor. Without it, all of them do.

The other fields keep their meaning. Without `logo`, the image shows `image` (a symbol or the GitHub avatar), with the name as text next to it from $250.

- **Link:** `url` from the overrides, then the website on the GitHub profile, then the GitHub profile.
- **Tagline:** only from the overrides, because GitHub bios are often too long. The run fails with a clear message when it is over 40 characters.
- **Mistakes:** an unknown field, tier, project or date in `overrides.json` stops the run.

Text is drawn as outlines from the Inter font, so its width is known and it looks the same on every system. A name with characters that Inter does not have falls back to the login.

## README updates

`morph/README.md` and `next-safe-action/packages/next-safe-action/README.md` (the root README there is a symlink) get two comments, `<!-- sponsors:start -->` and `<!-- sponsors:end -->`. A daily workflow in each repo, which can also run by hand, replaces the text between them with `generated/<project>/readme.html`.

When the block changes, the workflow opens or updates one pull request. It does not push to `main`, because the Morph ruleset requires pull requests and signed commits. Commits are made through the GitHub API, so GitHub signs them. Edoardo merges by hand, which is also a check on the new link. The workflow fails, and changes nothing, when a comment is missing or the download is empty.

`morph/packages/core/README.md` keeps its single image.

## Order of work

1. `sponsors-data`: the new look, files, overrides and documentation. This replaces the uncommitted changes to the two looks and keeps the new Premier tier.
2. `next-safe-action` and `morph`: the comments, the first block and the workflow, one pull request each. Do not touch the uncommitted website changes in the Morph checkout.

## Verification

- Run the generator with real data and with a fixture that has every tier, a company without a logo, a wide logo and a name with special characters.
- Check both themes and phone width in a real GitHub README on a test branch, including every link.
- Check that all old image URLs still return an image.

## Left to the builder

Exact sizes and spacing (start from the mockup), the library that turns text into outlines, and the action or API call that opens the pull request.
