# sponsors-data

The GitHub sponsors of [TheEdoRan](https://github.com/sponsors/TheEdoRan), as images and HTML for the READMEs and as JSON for the websites. A GitHub Action rebuilds the files once a day, when the overrides or the code change, and when you run it by hand.

## Files

All files are served from `https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/`. `<project>` is `morph` or `next-safe-action`. Every image has a `-light.svg` and a `-dark.svg` version.

| File | Use |
| --- | --- |
| `generated/<project>/readme.html` | The sponsors section for the README of the project, with one link for each company. |
| `generated/<project>/sponsors.json` | The sponsors that the website of the project shows. |
| `generated/companies/<login>` | The image of one company, current or past. A project that does not show its logo uses `<login>.<project>`. |
| `generated/<project>/backer`, `supporter`, `past` | The backers, the supporters, and the past sponsors who gave less than $100. |
| `generated/labels/<tier>` | The label above each tier. |
| `generated/button` | The "Become a sponsor" button. |
| `generated/sponsors.json` | All sponsors of all projects. |
| `generated/<project>`, `sponsors.svg` | All sponsors in one image, with no links. Published READMEs still show these images, so do not remove them. |

## Who shows where

- Sponsors from $100 a month, and past or one-time sponsors who gave $100 or more, have their own image and link. The link goes to `url` in the overrides, or else to the website on their GitHub profile, or else to the profile.
- Backers, supporters and the other past sponsors show as avatars, in one image for each group.
- A company with no logo shows its avatar. The name is next to it only for partners and higher, and for past sponsors who gave $250 or more. Backers also show their name, unless `backerNames` in `src/config.ts` is `false`.
- A tier with no sponsors does not show.
- A one-time payment counts as a past sponsorship, unless an override keeps the sponsor in a tier.
- Private sponsorships do not show.

When a company is no longer public, its image stays but is empty, so that old READMEs do not show a broken image.

## README block

Copy `generated/<project>/readme.html` into the README. The images update without a README change. Copy the block again when a company joins or leaves, or when a link or the order changes.

## Website data

`generated/<project>/sponsors.json` has a list for each tier (`premier`, `special`, `partner`, `sponsor`, `backer`, `supporter`), then `notable` (past, $100 or more) and `past`. Each sponsor has:

| Field | Content |
| --- | --- |
| `login`, `name` | The GitHub login and the name to show. |
| `url` | Where the sponsor links. |
| `image` | The GitHub avatar, or a symbol from an override. |
| `logo`, `logoDark` | The full logo with the name in it. When there is no `logo`, show `image`, with `name` if `showName` is `true`. When there is no `logoDark`, use `logo` in both themes. |
| `tagline` | A short text, at most 40 characters. |
| `description` | A longer text: from an override, or the GitHub bio or description. |
| `website` | The website on the GitHub profile. |
| `since` | When the monthly sponsorship started. |
| `showName` | `true` when the name shows next to the avatar: partners and higher, past sponsors who gave $250 or more, and backers. |
| `oneTime` | `true` for a past sponsor who only paid once. |
| `projects`, `logoProjects` | The projects from an override. The list is already filtered, and has no `logo` where the project does not show it. |

Only `login`, `name`, `url` and `image` are always there.

## Overrides

`overrides.json` changes what GitHub gives for a sponsor, by GitHub login. All fields are optional:

```json
{
	"acme": {
		"name": "Acme",
		"url": "https://acme.com",
		"logo": "logos/acme.svg",
		"logoDark": "logos/acme-dark.svg",
		"tagline": "Payments for developers.",
		"tier": "sponsor",
		"until": "2027-06-30",
		"projects": ["next-safe-action"]
	}
}
```

- `logo` is the full logo with the company name in it, as an SVG file with a `viewBox` in `logos/`. `logoDark` is the version for the dark theme. Logos keep their colors.
- `logoProjects` limits the logo to these projects. The others show the `image`. Without it, all projects show the logo.
- `image` replaces the GitHub avatar: a URL, or a path to a file in `logos/` (SVG, PNG, JPEG, WebP or GIF). The README shows it when there is no `logo`.
- `tagline` shows below the logo, for partners and higher.
- `description` replaces the GitHub bio in the JSON.
- `tier` keeps the sponsor in at least this tier, also when GitHub shows no sponsorship or only a one-time payment.
- `until` is the last day of `tier` (UTC). After it, the sponsor moves to the past sponsors, unless they still pay each month. Without it, `tier` has no end.
- `projects` limits the sponsor to these projects. Without it, all projects show the sponsor.

An error in this file stops the run, and the published files stay as they are.

### A company that wants its logo up before it pays

1. Add the company with `tier` and without `until`. Run the action and copy the README block.
2. After the payment, check that it came from the same GitHub login, and add `until`.
3. If the payment does not come, remove the company.

## Add a project

Add the name to `projects` in `src/config.ts`. The next run writes its files.

## Run locally

```sh
pnpm install
pnpm test
SPONSORS_TOKEN=<token with the read:user scope> pnpm build
```
