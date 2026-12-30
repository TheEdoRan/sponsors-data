import { backerNames, nameAmount, notableAmount, type Project, type Tier, tiers } from "./config.ts";
import type { Entity, Sponsorship } from "./github.ts";
import type { Override, Overrides } from "./overrides.ts";

/** One sponsor as the websites and the images show it. */
export type Sponsor = {
	login: string;
	name: string;
	/** Where the sponsor links: for companies their website, for people their GitHub profile. */
	url: string;
	/** The GitHub avatar, or a symbol from an override. */
	image: string;
	/** The full logo with the name in it, only from an override. The dark one is for the dark theme. */
	logo?: string;
	logoDark?: string;
	/** The projects that show the logo. The others show the image. Without it, all of them show the logo. */
	logoProjects?: Project[];
	/** A short text for below the logo, only from an override. */
	tagline?: string;
	/** A longer text: from an override, the GitHub bio, or the organization description. */
	description?: string;
	/** The website the sponsor shows on GitHub. */
	website?: string;
	/** When the current monthly sponsorship started, as an ISO date. */
	since?: string;
	/** True for a past sponsor who only paid once. */
	oneTime?: boolean;
	/** True when the name shows next to the avatar: for partners and higher, past sponsors who gave as much, and backers. */
	showName?: boolean;
	/** The projects that show the sponsor. Without it, all of them do. */
	projects?: Project[];
};

/**
 * The public sponsors by tier, then the ones who stopped or paid once: "notable" for those who gave $100 or more,
 * "past" for the others.
 */
export type Group = Tier | "notable" | "past";
export type Sponsors = Record<Group, Sponsor[]>;

/** The groups whose sponsors have their own image and link. */
export const companyGroups = ["premier", "special", "partner", "sponsor", "notable"] as const satisfies Group[];
export type CompanyGroup = (typeof companyGroups)[number];

/** The groups that show together in one image. */
export const peopleGroups = ["backer", "supporter", "past"] as const satisfies Group[];
export type PeopleGroup = (typeof peopleGroups)[number];

/** From the highest price to the lowest. */
const tierOrder = Object.keys(tiers) as Tier[];

/** The higher of two tiers. */
function highest(a: Tier | undefined, b: Tier | undefined) {
	return tierOrder.find((tier) => tier === a || tier === b);
}

/** GitHub keeps the website as the user typed it, so it can come without a protocol. */
function toUrl(value: string | null) {
	if (!value) return undefined;
	try {
		return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`).href;
	} catch {
		return undefined;
	}
}

type Details = Pick<Sponsor, "since" | "oneTime" | "showName">;

function toSponsor(
	entity: Entity,
	override: Override,
	isCompany: boolean,
	details: Details
): Sponsor {
	const { login, name, avatarUrl, bio, description, websiteUrl } = entity;
	const website = toUrl(websiteUrl);
	const { tier: _tier, until: _until, ...changes } = override;
	return {
		login,
		name: name || login,
		url: (isCompany && website) || `https://github.com/${login}`,
		image: avatarUrl,
		description: (bio || description)?.trim() || undefined,
		website,
		...details,
		...changes,
	};
}

/**
 * Puts each sponsor in one group. Monthly sponsors come with the longest first, past sponsors with the largest amount
 * first. A one-time payment counts as a past sponsorship, unless an override keeps the sponsor in a tier.
 *
 * `added` has the accounts from the overrides that have no sponsorship on GitHub. `today` is YYYY-MM-DD.
 */
export function groupSponsors(sponsorships: Sponsorship[], added: Entity[], overrides: Overrides, today: string) {
	type Entry = { entity: Entity; tier?: Tier; since?: string; amount: number; oneTime?: boolean };
	const entries = new Map<string, Entry>();
	for (const { createdAt, isActive, isOneTimePayment, tier, sponsorEntity } of sponsorships) {
		if (!sponsorEntity) continue;
		const amount = tier?.monthlyPriceInDollars ?? 0;
		const entry: Entry = entries.get(sponsorEntity.login) ?? { entity: sponsorEntity, amount: 0, oneTime: true };
		entries.set(sponsorEntity.login, entry);
		// A sponsor can have more than one sponsorship. The largest amount counts.
		entry.amount = Math.max(entry.amount, amount);
		entry.oneTime &&= isOneTimePayment;
		if (isActive && !isOneTimePayment) {
			entry.tier = highest(entry.tier, tierOrder.find((name) => amount >= tiers[name]) ?? "supporter");
			entry.since ??= createdAt;
		}
	}
	for (const entity of added) {
		const tier = overrides[entity.login.toLowerCase()]?.tier;
		if (tier && !entries.has(entity.login)) entries.set(entity.login, { entity, amount: tiers[tier] });
	}

	const sponsors: Sponsors = {
		premier: [],
		special: [],
		partner: [],
		sponsor: [],
		backer: [],
		supporter: [],
		notable: [],
		past: [],
	};
	const add = (group: Group, entity: Entity, details: Details) => {
		const isCompany = (companyGroups as readonly Group[]).includes(group);
		sponsors[group].push(toSponsor(entity, overrides[entity.login.toLowerCase()] ?? {}, isCompany, details));
	};

	const past: Entry[] = [];
	for (const entry of entries.values()) {
		const { tier, until } = overrides[entry.entity.login.toLowerCase()] ?? {};
		const kept = tier && (!until || today <= until) ? tier : undefined;
		const group = highest(entry.tier, kept);
		if (group) {
			const showName = tiers[group] >= nameAmount || (group === "backer" && backerNames);
			add(group, entry.entity, { since: entry.since, showName: showName || undefined });
		}
		else past.push(entry);
	}
	for (const { entity, amount, oneTime } of past.toSorted((a, b) => b.amount - a.amount)) {
		add(amount >= notableAmount ? "notable" : "past", entity, { oneTime, showName: amount >= nameAmount || undefined });
	}
	return sponsors;
}

/** True when the project shows the image of a sponsor instead of the logo that other projects show. */
const hidesLogo = ({ logoProjects }: Sponsor, project: Project) => !!logoProjects && !logoProjects.includes(project);

/**
 * The image file of a company in generated/, without the theme. A project that hides the logo has its own file. The dot
 * keeps it apart from the other files, because a GitHub login has no dots.
 */
export function companyFile(company: Sponsor, project: Project) {
	const file = `companies/${company.login.toLowerCase()}`;
	return hidesLogo(company, project) ? `${file}.${project}` : file;
}

/** The sponsors that one project shows, without the logos that it hides. */
export function forProject(sponsors: Sponsors, project: Project) {
	return Object.fromEntries(
		Object.entries(sponsors).map(([group, list]) => [
			group,
			list
				.filter((sponsor) => !sponsor.projects || sponsor.projects.includes(project))
				.map((sponsor) =>
					hidesLogo(sponsor, project) ? { ...sponsor, logo: undefined, logoDark: undefined } : sponsor
				),
		])
	) as Sponsors;
}
