/** The GitHub account that receives the sponsorships. */
export const maintainer = "TheEdoRan";

/** Where the generated files are served from. Files from this repo get absolute URLs under this base. */
export const publicBase = "https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/";

/** The projects that show sponsors. Each one gets its own README block and its own JSON file. */
export const projects = ["morph", "next-safe-action"] as const;
export type Project = (typeof projects)[number];

/** The monthly price of each tier, from the highest to the lowest. A sponsor goes in the highest tier they reach. */
export const tiers = {
	premier: 1000,
	special: 500,
	partner: 250,
	sponsor: 100,
	backer: 25,
	supporter: 5,
};
export type Tier = keyof typeof tiers;

/** A past or one-time sponsor who gave at least this many dollars, at once or in a month, keeps their own image and link. */
export const notableAmount = 100;

/** A sponsor who gave at least this many dollars, at once or in a month, shows their name when they have no logo. */
export const nameAmount = 250;

/** Shows the name of backers next to their avatar, as the Backer tier on GitHub promises. */
export const backerNames = true;

/** The longest tagline that fits below a logo, in characters. */
export const maxTagline = 40;
