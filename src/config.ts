/** The GitHub account that receives the sponsorships. */
export const maintainer = "TheEdoRan";

/** Where the generated files are served from. Logos from overrides get absolute URLs under this base. */
export const publicBase = "https://raw.githubusercontent.com/TheEdoRan/sponsors-data/main/";

/** The tiers on GitHub Sponsors. */
export type Tier = "special" | "partner" | "sponsor" | "backer" | "supporter";

/** The monthly price of each tier. A sponsor goes in the highest tier that their monthly amount reaches. */
export const tiers: Record<Tier, number> = {
	special: 500,
	partner: 250,
	sponsor: 100,
	backer: 25,
	supporter: 5,
};

/** A past or one-time sponsor who gave at least this many dollars, at once or in a month, gets a larger place. */
export const notableAmount = 100;

/** The number of places each row of the image shows. A place with no sponsor is drawn empty, as an invitation. */
export const places = { special: 3, partner: 3, sponsor: 6, people: 16 };
