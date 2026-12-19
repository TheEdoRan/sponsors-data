import { maintainer, notableAmount, type Tier, tiers } from "./config.ts";

/** One sponsor as the websites and the images show it. The image is a logo or an avatar. */
export type Sponsor = {
	login: string;
	name: string;
	url: string;
	image: string;
	/** A short text about the sponsor: the GitHub bio, the organization description, or a tagline from an override. */
	description?: string;
	/** The website the sponsor shows on GitHub. */
	website?: string;
	/** When the current sponsorship started, as an ISO date. Only current sponsors have it. */
	since?: string;
	/** True for a past sponsor who only paid once. */
	oneTime?: boolean;
};

/**
 * The public sponsors by tier, then the public sponsors who stopped or paid once: "notable" for those who gave $100 or
 * more, "past" for the others.
 */
export type Sponsors = Record<Tier | "notable" | "past", Sponsor[]>;

/** Changes to what GitHub gives for a sponsor, by GitHub login in lower case. */
export type Overrides = Record<string, Partial<Omit<Sponsor, "login">>>;

/** The tiers from the highest price to the lowest. Custom amounts go in the highest tier they reach. */
const tierOrder = (Object.keys(tiers) as Tier[]).toSorted((a, b) => tiers[b] - tiers[a]);

const query = `query ($login: String!, $after: String) {
	user(login: $login) {
		sponsorshipsAsMaintainer(first: 100, after: $after, activeOnly: false, orderBy: { field: CREATED_AT, direction: ASC }) {
			pageInfo { hasNextPage endCursor }
			nodes {
				createdAt
				isActive
				isOneTimePayment
				tier { monthlyPriceInDollars }
				sponsorEntity {
					... on User { login name avatarUrl(size: 160) bio websiteUrl }
					... on Organization { login name avatarUrl(size: 160) description websiteUrl }
				}
			}
		}
	}
}`;

type Entity = {
	login: string;
	name: string | null;
	avatarUrl: string;
	bio?: string | null;
	description?: string | null;
	websiteUrl: string | null;
};

type Sponsorship = {
	createdAt: string;
	isActive: boolean;
	isOneTimePayment: boolean;
	tier: { monthlyPriceInDollars: number } | null;
	sponsorEntity: Entity | null;
};

type Page = {
	data?: {
		user: {
			sponsorshipsAsMaintainer: {
				pageInfo: { hasNextPage: boolean; endCursor: string | null };
				nodes: Sponsorship[];
			};
		} | null;
	};
	errors?: { message: string }[];
};

/** Reads every public sponsorship, current and past, oldest first. GitHub leaves private sponsorships out. */
async function fetchSponsorships(token: string) {
	const sponsorships: Sponsorship[] = [];
	let after: string | null = null;
	do {
		const response = await fetch("https://api.github.com/graphql", {
			method: "POST",
			headers: { authorization: `bearer ${token}`, "content-type": "application/json" },
			body: JSON.stringify({ query, variables: { login: maintainer, after } }),
		});
		const page = (await response.json()) as Page;
		const connection = page.data?.user?.sponsorshipsAsMaintainer;
		if (!response.ok || page.errors || !connection) {
			throw new Error(page.errors?.map((error) => error.message).join("; ") || `HTTP ${response.status}`);
		}
		sponsorships.push(...connection.nodes);
		after = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
	} while (after);
	return sponsorships;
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

/**
 * The public sponsors of the maintainer, by tier, with the longest sponsors first. A one-time payment counts as a past
 * sponsorship. Past sponsors come with the largest amount first, and the ones who gave $100 or more are notable.
 */
export async function getSponsors(token: string, overrides: Overrides): Promise<Sponsors> {
	const toSponsor = (entity: Entity, details: Pick<Sponsor, "since" | "oneTime">): Sponsor => {
		const { login, name, avatarUrl, bio, description, websiteUrl } = entity;
		return {
			login,
			name: name || login,
			url: `https://github.com/${login}`,
			image: avatarUrl,
			description: (bio || description)?.trim() || undefined,
			website: toUrl(websiteUrl),
			...details,
			...overrides[login.toLowerCase()],
		};
	};

	const sponsors: Sponsors = {
		special: [],
		partner: [],
		sponsor: [],
		backer: [],
		supporter: [],
		notable: [],
		past: [],
	};
	const sponsorships = await fetchSponsorships(token);

	const current = sponsorships.filter((sponsorship) => sponsorship.isActive && !sponsorship.isOneTimePayment);
	const seen = new Set<string>();
	for (const { createdAt, tier, sponsorEntity } of current) {
		if (!sponsorEntity || seen.has(sponsorEntity.login)) continue;
		seen.add(sponsorEntity.login);
		const amount = tier?.monthlyPriceInDollars ?? 0;
		const key = tierOrder.find((name) => amount >= tiers[name]) ?? "supporter";
		sponsors[key].push(toSponsor(sponsorEntity, { since: createdAt }));
	}

	// A past sponsor can have more than one sponsorship. The largest amount counts. "One-time" means that each
	// sponsorship was a single payment.
	const past = new Map<string, { entity: Entity; amount: number; oneTime: boolean }>();
	for (const { isOneTimePayment, tier, sponsorEntity } of sponsorships) {
		if (!sponsorEntity || seen.has(sponsorEntity.login)) continue;
		const before = past.get(sponsorEntity.login);
		past.set(sponsorEntity.login, {
			entity: sponsorEntity,
			amount: Math.max(tier?.monthlyPriceInDollars ?? 0, before?.amount ?? 0),
			oneTime: isOneTimePayment && (before?.oneTime ?? true),
		});
	}
	for (const { entity, amount, oneTime } of [...past.values()].toSorted((a, b) => b.amount - a.amount)) {
		sponsors[amount >= notableAmount ? "notable" : "past"].push(toSponsor(entity, { oneTime }));
	}
	return sponsors;
}
