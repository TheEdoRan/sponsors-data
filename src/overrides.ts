import { maxTagline, type Project, projects, type Tier, tiers } from "./config.ts";

/** Changes to what GitHub gives for one sponsor. */
export type Override = {
	name?: string;
	/** Where the sponsor links. */
	url?: string;
	/** A symbol to show instead of the GitHub avatar: a URL or a path in logos/. */
	image?: string;
	/** The full logo with the company name in it: an SVG file in logos/. The dark one is for the dark theme. */
	logo?: string;
	logoDark?: string;
	/** The projects that show the logo. The others show the image. Without it, all of them show the logo. */
	logoProjects?: Project[];
	/** A short text below the logo, for partners and higher. */
	tagline?: string;
	/** A longer text about the sponsor, for the websites. */
	description?: string;
	/** Keeps the sponsor in at least this tier, also when GitHub shows no sponsorship or a one-time payment. */
	tier?: Tier;
	/** The last day of `tier`, as YYYY-MM-DD in UTC. Without it, `tier` has no end. */
	until?: string;
	/** The projects that show the sponsor. Without it, all of them do. */
	projects?: Project[];
};

/** Overrides by GitHub login in lower case. */
export type Overrides = Record<string, Override>;

const projectFields = ["projects", "logoProjects"];
const textFields = ["name", "url", "image", "logo", "logoDark", "tagline", "description", "tier", "until"];

function isDate(value: string) {
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) && value.length === 10;
}

/** Checks overrides.json, so that a typing error stops the run instead of hiding a sponsor. */
export function parseOverrides(json: string): Overrides {
	const overrides: Overrides = {};
	for (const [login, value] of Object.entries(JSON.parse(json) as Record<string, Record<string, unknown>>)) {
		const check = (ok: boolean, message: string) => {
			if (!ok) throw new Error(`overrides.json, ${login}: ${message}`);
		};
		for (const [field, content] of Object.entries(value)) {
			if (projectFields.includes(field)) {
				check(
					Array.isArray(content) && content.length > 0 && content.every((name) => projects.includes(name)),
					`"${field}" must be a list of: ${projects.join(", ")}`
				);
				continue;
			}
			check(textFields.includes(field), `unknown field "${field}"`);
			check(typeof content === "string" && content !== "", `"${field}" must be a text`);
		}
		const override = value as Override;
		const { url, logo, logoDark, tagline, tier, until, logoProjects } = override;
		check(url === undefined || /^https?:\/\//i.test(url), `"url" must start with https://`);
		for (const file of [logo, logoDark]) {
			check(file === undefined || /^logos\/.+\.svg$/i.test(file), `"${file}" must be an SVG file in logos/`);
		}
		check(!logoDark || !!logo, `"logoDark" needs "logo"`);
		check(!logoProjects || !!logo, `"logoProjects" needs "logo"`);
		check((tagline?.length ?? 0) <= maxTagline, `"tagline" is longer than ${maxTagline} characters`);
		check(tier === undefined || Object.hasOwn(tiers, tier), `unknown tier "${tier}"`);
		check(until === undefined || isDate(until), `"until" must be a date such as 2027-06-30`);
		check(!until || !!tier, `"until" needs "tier"`);
		check(!Object.hasOwn(overrides, login.toLowerCase()), "is there more than once");
		overrides[login.toLowerCase()] = override;
	}
	return overrides;
}
