# sponsors-data

The GitHub sponsors of [TheEdoRan](https://github.com/sponsors/TheEdoRan), as JSON for the websites and as SVG images for the READMEs. A GitHub Action rebuilds the files once a day, when the overrides or the code change, and when you run it by hand.

## Files

All files are served from `https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/`.

| File | Use |
| --- | --- |
| `generated/sponsors.json` | Every public sponsor by tier (`special`, `partner`, `sponsor`, `backer`, `supporter`), then past sponsors (`notable` for $100 or more, `past` for the others). |
| `generated/morph-light.svg`, `generated/morph-dark.svg` | The README image for Morph. |
| `generated/next-safe-action-light.svg`, `generated/next-safe-action-dark.svg` | The README image for next-safe-action. |
| `sponsors.svg` | A copy of the next-safe-action light image. Old READMEs on npm still link to it. |

In a README, show the image that matches the GitHub theme:

```html
<p align="center">
  <a href="https://github.com/sponsors/TheEdoRan">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/generated/next-safe-action-dark.svg" />
      <img src="https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/generated/next-safe-action-light.svg" alt="Sponsors" />
    </picture>
  </a>
</p>
```

## Overrides

`overrides.json` changes what GitHub gives for a sponsor, by GitHub login. Use it when a sponsor asks for a logo instead of the avatar, for a link to their site instead of their GitHub profile, or for a different name or tagline:

```json
{
	"acme": {
		"name": "Acme",
		"url": "https://acme.com",
		"image": "logos/acme.svg",
		"description": "Payments for developers."
	}
}
```

- `name` is the label, `url` is where the sponsor links, `description` is the tagline.
- `image` is a URL, or a path to a file in `logos/` (SVG, PNG, JPEG, WebP or GIF). The images embed the logo, and `sponsors.json` gives its absolute URL.
- A logo keeps its shape. A GitHub avatar is square and gets round corners.

## Add a project

Each project has its own look in `src/looks/`, in the style of its website. To add a project, add a look there and add it to `projects` in `src/generate.ts`. The next run writes `generated/<project>-light.svg` and `generated/<project>-dark.svg`.

## Run locally

```sh
pnpm install
SPONSORS_TOKEN=<token with the read:user scope> pnpm build
```
